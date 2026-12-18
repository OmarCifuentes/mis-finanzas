package io.github.omarcifuentes.misfinanzas;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Cola de avisos de Nu guardada en el celular. Cada aviso se sube como un issue «Aviso Nu» del depósito privado,
 * igual que hacía MacroDroid, y la app web los lee con leerBuzon(). Si no hay internet o todavía no hay clave,
 * el aviso se queda en la cola y se reintenta después: nunca se pierde.
 */
final class Buzon {
    private static final String PREFS = "buzon";
    private static final int MAX_COLA = 300;
    private static final int TRABAJO = 1;
    private static final Object CANDADO = new Object();
    private static final java.util.concurrent.atomic.AtomicBoolean ENVIANDO = new java.util.concurrent.atomic.AtomicBoolean(false);
    private static final java.util.concurrent.atomic.AtomicBoolean OTRA_VUELTA = new java.util.concurrent.atomic.AtomicBoolean(false);

    private Buzon() {}

    static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Guarda un aviso nuevo. Descarta la misma notificación repetida (Android la vuelve a publicar al actualizarla). */
    static void agregar(Context c, String llave, String cuerpo, long hora) {
        synchronized (CANDADO) {
            SharedPreferences p = prefs(c);
            String firma = llave + "|" + cuerpo;
            if (firma.equals(p.getString("ultimaFirma", "")) && Math.abs(hora - p.getLong("ultimaHora", 0)) < 3000) return;
            try {
                JSONArray cola = new JSONArray(p.getString("cola", "[]"));
                JSONObject a = new JSONObject();
                a.put("cuerpo", cuerpo);
                a.put("hora", hora);
                cola.put(a);
                while (cola.length() > MAX_COLA) cola.remove(0);
                p.edit()
                    .putString("cola", cola.toString())
                    .putString("ultimaFirma", firma)
                    .putLong("ultimaHora", hora)
                    .putLong("ultimoAviso", System.currentTimeMillis())
                    .putString("ultimoTitulo", cuerpo.split("\\|", 2)[0].trim())
                    .putInt("capturados", p.getInt("capturados", 0) + 1)
                    .commit(); // a disco ya: si Android mata el proceso, el aviso no se pierde
            } catch (Exception e) {
                p.edit().putString("error", "No pude guardar un aviso: " + e.getMessage()).apply();
            }
        }
        enviarEnSegundoPlano(c);
    }

    static void configurar(Context c, String clave, String repo) {
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit();
        if (clave == null || clave.isEmpty() || repo == null || repo.isEmpty()) e.remove("clave").remove("repo");
        else e.putString("clave", clave).putString("repo", repo);
        e.remove("error").apply();
        enviarEnSegundoPlano(c);
    }

    static int pendientes(Context c) {
        try { return new JSONArray(prefs(c).getString("cola", "[]")).length(); } catch (Exception e) { return 0; }
    }

    static void enviarEnSegundoPlano(Context c) {
        final Context app = c.getApplicationContext();
        new Thread(() -> enviar(app, false), "envio-avisos").start();
    }

    /** Resultado de la última subida: ¿vale la pena reintentar sola (sin internet, GitHub caído, límite de uso)? */
    static volatile boolean reintentable = false;
    /** enviar() devuelve esto si otro hilo ya estaba subiendo. */
    static final int OCUPADO = -1;

    /**
     * Sube lo que haya en la cola. Devuelve cuántos subió. Si falla por algo pasajero y no lo llamó el trabajo de
     * reintento, programa uno para cuando haya internet (el trabajo de reintento usa su propio backoff).
     */
    static int enviar(Context c, boolean desdeTrabajo) {
        int subidos = 0;
        // Si otro hilo está subiendo, deja la marca para que dé otra vuelta al terminar: así no queda nada sin subir.
        OTRA_VUELTA.set(true);
        while (OTRA_VUELTA.get()) {
            if (!ENVIANDO.compareAndSet(false, true)) return subidos > 0 ? subidos : OCUPADO; // el que está subiendo verá la marca
            OTRA_VUELTA.set(false);
            boolean falta = false;
            try {
                SharedPreferences p = prefs(c);
                String clave = p.getString("clave", "");
                String repo = p.getString("repo", "");
                if (clave.isEmpty() || repo.isEmpty()) { reintentable = false; return subidos; }
                while (true) {
                    JSONObject a;
                    synchronized (CANDADO) {
                        JSONArray cola = new JSONArray(p.getString("cola", "[]"));
                        if (cola.length() == 0) break;
                        a = cola.getJSONObject(0);
                    }
                    int codigo = subir(clave, repo, a.getString("cuerpo"), a.getLong("hora"));
                    // 401/403/404: la llave; 408/429/-1/-3/5xx: pasajero; 3xx: el depósito cambió. Cualquier otro 4xx se aparta.
                    boolean apartar = codigo >= 400 && codigo < 500 && codigo != 401 && codigo != 403 && codigo != 404 && codigo != 408 && codigo != 429;
                    if (codigo == 201 || apartar) {
                        // 201: listo. 400/410/422: GitHub nunca lo va a aceptar; se aparta para no tapar a los demás.
                        synchronized (CANDADO) {
                            JSONArray cola = new JSONArray(p.getString("cola", "[]"));
                            // Solo se quita si sigue siendo el mismo aviso (la cola pudo recortarse mientras subía).
                            if (cola.length() > 0 && cola.getJSONObject(0).optLong("hora") == a.getLong("hora")
                                && cola.getJSONObject(0).optString("cuerpo").equals(a.getString("cuerpo"))) cola.remove(0);
                            SharedPreferences.Editor e = p.edit().putString("cola", cola.toString());
                            if (codigo == 201) e.putLong("ultimoEnvio", System.currentTimeMillis()).putInt("enviados", p.getInt("enviados", 0) + 1).remove("error");
                            else {
                                JSONArray mal = new JSONArray(p.getString("fallidos", "[]"));
                                mal.put(a);
                                while (mal.length() > 20) mal.remove(0);
                                e.putString("fallidos", mal.toString()).putString("error", "GitHub rechazó un aviso (" + codigo + "): lo aparté.");
                            }
                            e.commit();
                        }
                        if (codigo == 201) subidos++;
                    } else {
                        reintentable = codigo == -1 || codigo == -3 || codigo >= 500 || codigo == 429 || codigo == 408;
                        String error = codigo == 401 ? "La llave de GitHub ya no sirve: pega una nueva en Ajustes."
                            : codigo == 403 || codigo == 404 ? "La llave no tiene permiso para crear avisos en el depósito privado (Issues: Read and write)."
                            : codigo == -1 ? "Sin internet: los avisos se subirán cuando vuelva la conexión."
                            : codigo == -3 || codigo == 429 ? "GitHub pidió esperar un rato: lo intento más tarde."
                            : codigo >= 300 && codigo < 400 ? "El depósito privado cambió de nombre o de dueño: vuelve a pegar la llave en Ajustes."
                            : "GitHub respondió " + codigo + ": lo intento otra vez más tarde.";
                        p.edit().putString("error", error).apply();
                        falta = true;
                        break;
                    }
                }
                if (!falta) reintentable = false;
            } catch (Exception e) {
                prefs(c).edit().putString("error", "Error al subir avisos: " + e.getMessage()).apply();
                falta = true;
                reintentable = true;
            } finally {
                ENVIANDO.set(false);
            }
            if (falta) {
                if (reintentable && !desdeTrabajo) programarReintento(c);
                break;
            }
        }
        return subidos;
    }

    private static int subir(String clave, String repo, String cuerpo, long hora) {
        HttpURLConnection con = null;
        try {
            JSONObject issue = new JSONObject();
            issue.put("title", "Aviso Nu");
            // La hora real de la notificación va al final: si el aviso se sube tarde, la app igual lo anota el día correcto.
            issue.put("body", cuerpo + "\n\ncapturado: " + hora);
            byte[] datos = issue.toString().getBytes(StandardCharsets.UTF_8);
            con = (HttpURLConnection) new URL("https://api.github.com/repos/" + repo + "/issues").openConnection();
            con.setRequestMethod("POST");
            con.setInstanceFollowRedirects(false); // un POST redirigido se vuelve GET y parecería que salió bien
            con.setConnectTimeout(15000);
            con.setReadTimeout(20000);
            con.setDoOutput(true);
            con.setRequestProperty("Authorization", "Bearer " + clave);
            con.setRequestProperty("Accept", "application/vnd.github+json");
            con.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            con.setRequestProperty("User-Agent", "mis-finanzas-android");
            con.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            try (OutputStream o = con.getOutputStream()) { o.write(datos); }
            int codigo = con.getResponseCode();
            if ((codigo == 403 || codigo == 429) && ("0".equals(con.getHeaderField("X-RateLimit-Remaining")) || con.getHeaderField("Retry-After") != null)) codigo = -3;
            InputStream in = codigo < 400 ? con.getInputStream() : con.getErrorStream();
            if (in != null) { while (in.read() != -1) { /* vaciar */ } in.close(); }
            return codigo;
        } catch (java.io.IOException e) {
            return -1;
        } catch (Exception e) {
            return -2;
        } finally {
            if (con != null) con.disconnect();
        }
    }

    static void programarReintento(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null || js.getPendingJob(TRABAJO) != null) return; // ya hay uno esperando: no se reemplaza
        JobInfo trabajo = new JobInfo.Builder(TRABAJO, new ComponentName(c, Reintento.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setBackoffCriteria(60000, JobInfo.BACKOFF_POLICY_EXPONENTIAL)
            .setPersisted(false)
            .build();
        try { js.schedule(trabajo); } catch (RuntimeException ignorar) { /* demasiados trabajos: el próximo aviso lo reintenta */ }
    }

    /** Estado para mostrar en Ajustes de la app. */
    static JSONObject estado(Context c, boolean permiso) {
        JSONObject e = new JSONObject();
        SharedPreferences p = prefs(c);
        try {
            e.put("permiso", permiso);
            e.put("conClave", !p.getString("clave", "").isEmpty());
            e.put("pendientes", pendientes(c));
            e.put("capturados", p.getInt("capturados", 0));
            e.put("enviados", p.getInt("enviados", 0));
            e.put("ultimoAviso", p.getLong("ultimoAviso", 0));
            e.put("ultimoTitulo", p.getString("ultimoTitulo", ""));
            e.put("ultimoEnvio", p.getLong("ultimoEnvio", 0));
            e.put("conectado", p.getLong("conectado", 0));
            e.put("error", p.getString("error", ""));
        } catch (Exception ignorar) { }
        return e;
    }
}
