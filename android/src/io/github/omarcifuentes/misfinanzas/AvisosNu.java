package io.github.omarcifuentes.misfinanzas;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Escucha las notificaciones del celular y guarda solo las de Nu, con el mismo formato que usaba MacroDroid:
 * «título | texto». Las demás apps se ignoran sin leerlas.
 */
public class AvisosNu extends NotificationListenerService {

    static boolean esNu(String paquete) {
        return paquete != null && (paquete.equals("com.nu.production") || paquete.startsWith("com.nu.") || paquete.startsWith("com.nubank"));
    }

    @Override
    public void onListenerConnected() {
        Buzon.prefs(this).edit().putLong("conectado", System.currentTimeMillis()).apply();
        Buzon.enviarEnSegundoPlano(this);
    }

    @Override
    public void onListenerDisconnected() {
        Buzon.prefs(this).edit().putLong("conectado", 0).apply();
        // Android a veces suelta el servicio (ahorro de batería): se pide que lo vuelva a conectar.
        try { requestRebind(new android.content.ComponentName(this, AvisosNu.class)); } catch (Exception ignorar) { }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || !esNu(sbn.getPackageName())) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        // Las fijas («Nu está protegiendo tu cuenta») y los resúmenes de grupo no son movimientos.
        if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0 || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle x = n.extras;
        if (x == null) return;
        String titulo = texto(x.getCharSequence(Notification.EXTRA_TITLE));
        String cuerpo = texto(x.getCharSequence(Notification.EXTRA_TEXT));
        String largo = texto(x.getCharSequence(Notification.EXTRA_BIG_TEXT));
        if (largo.length() > cuerpo.length()) cuerpo = largo;
        if (titulo.isEmpty() && cuerpo.isEmpty()) return; // los avisos vacíos « | » no sirven
        Buzon.agregar(this, sbn.getKey(), titulo + " | " + cuerpo, sbn.getPostTime());
    }

    private static String texto(CharSequence s) {
        return s == null ? "" : s.toString().replace('\n', ' ').replaceAll("\\s+", " ").trim();
    }
}
