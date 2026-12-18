package io.github.omarcifuentes.misfinanzas;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;

/**
 * La pantalla de la app: muestra Mis finanzas (la misma página de GitHub Pages, así las mejoras llegan solas)
 * y le presta a la página lo que el navegador no tiene: el lector de avisos de Nu, el dictado por voz,
 * guardar copias en Descargas y recibir textos compartidos.
 */
public class Principal extends Activity {
    static final String SITIO = "https://omarcifuentes.github.io/mis-finanzas/";
    private static final int PEDIR_ARCHIVO = 10;
    private static final int PEDIR_VOZ = 11;

    private WebView web;
    private ValueCallback<Uri[]> esperaArchivo;

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        web = new WebView(this);
        web.setBackgroundColor(0xfff5f3ee);
        setContentView(web);
        // Android 15 dibuja la app debajo de la barra de estado: se deja el espacio para que nada quede tapado.
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets b = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsets.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " MisFinanzasAndroid/1");
        // La depuración remota solo en una compilación de prueba (nadie con un cable puede leer los datos).
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);

        web.addJavascriptInterface(new Puente(), "Nativo");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (esDeLaApp(u)) return false;
                // Enlaces de afuera (GitHub, ayuda de Nu…) se abren en el navegador.
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignorar) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (esperaArchivo != null) esperaArchivo.onReceiveValue(null);
                esperaArchivo = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try { startActivityForResult(Intent.createChooser(i, "Elige el archivo"), PEDIR_ARCHIVO); }
                catch (ActivityNotFoundException e) { esperaArchivo = null; return false; }
                return true;
            }
        });

        if (guardado == null || web.restoreState(guardado) == null) web.loadUrl(direccion(getIntent()));
    }

    /** Solo la página de la app (https, GitHub Pages) se abre adentro y puede usar el puente. */
    static boolean esDeLaApp(Uri u) {
        return u != null && "https".equals(u.getScheme()) && "omarcifuentes.github.io".equals(u.getHost())
            && u.getPath() != null && u.getPath().startsWith("/mis-finanzas");
    }

    /** Si llegó un texto compartido (p. ej. desde WhatsApp), la página lo anota como frase. */
    private static String direccion(Intent i) {
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) {
            String t = i.getStringExtra(Intent.EXTRA_TEXT);
            if (t != null && !t.trim().isEmpty()) {
                try { return SITIO + "?texto=" + URLEncoder.encode(t.trim(), "UTF-8"); }
                catch (java.io.UnsupportedEncodingException e) { return SITIO; }
            }
        }
        return SITIO;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (Intent.ACTION_SEND.equals(i.getAction())) web.loadUrl(direccion(i));
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Al abrir la app se suben los avisos que estaban esperando y la página los lee enseguida.
        new Thread(() -> {
            int n = Buzon.enviar(getApplicationContext(), false);
            if (n > 0) js("window.avisosNativosSubidos && avisosNativosSubidos(" + n + ")");
        }, "abrir-avisos").start();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        web.saveState(b);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent datos) {
        super.onActivityResult(pedido, resultado, datos);
        if (pedido == PEDIR_ARCHIVO) {
            if (esperaArchivo == null) return;
            Uri[] r = null;
            if (resultado == RESULT_OK && datos != null) {
                if (datos.getClipData() != null) {
                    ArrayList<Uri> l = new ArrayList<>();
                    for (int k = 0; k < datos.getClipData().getItemCount(); k++) l.add(datos.getClipData().getItemAt(k).getUri());
                    r = l.toArray(new Uri[0]);
                } else if (datos.getData() != null) r = new Uri[]{datos.getData()};
            }
            esperaArchivo.onReceiveValue(r);
            esperaArchivo = null;
        } else if (pedido == PEDIR_VOZ) {
            String dicho = "";
            if (resultado == RESULT_OK && datos != null) {
                ArrayList<String> r = datos.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (r != null && !r.isEmpty()) dicho = r.get(0);
            }
            js("window.dictadoNativo && dictadoNativo(" + JSONObject.quote(dicho) + ")");
        }
    }

    /** Ejecuta JavaScript en la página, si la pantalla sigue viva y está mostrando la app. */
    private void js(String codigo) {
        runOnUiThread(() -> {
            if (isDestroyed() || web == null || !esDeLaApp(Uri.parse(String.valueOf(web.getUrl())))) return;
            web.evaluateJavascript(codigo, null);
        });
    }

    private void abrir(Intent i) {
        try { startActivity(i); }
        catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, "Este celular no tiene esa pantalla de ajustes: búscala en Ajustes de Android.", Toast.LENGTH_LONG).show();
        }
    }

    private boolean permisoAvisos() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        return nm != null && nm.isNotificationListenerAccessGranted(new ComponentName(this, AvisosNu.class));
    }

    /** Lo que la página puede pedirle al celular (window.Nativo). */
    final class Puente {
        @JavascriptInterface public int version() { return 1; }

        @JavascriptInterface public void configurar(String clave, String repo) { Buzon.configurar(Principal.this, clave, repo); }

        @JavascriptInterface public String estado() { return Buzon.estado(Principal.this, permisoAvisos()).toString(); }

        @JavascriptInterface public void enviarAhora() {
            new Thread(() -> {
                int n = Buzon.enviar(getApplicationContext(), false);
                js("window.avisosNativosSubidos && avisosNativosSubidos(" + Math.max(0, n) + ")");
            }, "enviar-ahora").start();
        }

        @JavascriptInterface public void abrirPermiso() {
            runOnUiThread(() -> {
                Intent i;
                if (Build.VERSION.SDK_INT >= 30) {
                    i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS);
                    i.putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(Principal.this, AvisosNu.class).flattenToString());
                } else i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                try { startActivity(i); }
                catch (ActivityNotFoundException e) { abrir(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); }
            });
        }

        @JavascriptInterface public void abrirInfoApp() {
            runOnUiThread(() -> abrir(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface public void abrirBateria() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); }
                catch (ActivityNotFoundException e) { abrir(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
            });
        }

        @JavascriptInterface public void dictar() {
            runOnUiThread(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-CO");
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, "¿Qué gastaste?");
                try { startActivityForResult(i, PEDIR_VOZ); }
                catch (ActivityNotFoundException e) {
                    Toast.makeText(Principal.this, "Este celular no tiene dictado por voz: usa el micrófono del teclado.", Toast.LENGTH_LONG).show();
                    js("window.dictadoNativo && dictadoNativo('')");
                }
            });
        }

        /** Guarda un archivo de texto (la copia en JSON) en la carpeta Descargas. */
        @JavascriptInterface public boolean guardarArchivo(String nombre, String contenido) {
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, nombre);
                v.put(MediaStore.Downloads.MIME_TYPE, nombre.endsWith(".json") ? "application/json" : "text/plain");
                ContentResolver cr = getContentResolver();
                Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return false;
                try (OutputStream o = cr.openOutputStream(u)) {
                    if (o == null) return false;
                    o.write(contenido.getBytes(StandardCharsets.UTF_8));
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
