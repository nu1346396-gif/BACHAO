package com.noorullah.bachao;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * App ke andar se update: naya APK download kar ke Android ke "session installer" se install.
 * (Session install par "restricted setting" wali rok nahin lagti, aur Shield ki ijazat qaim rehti hai.)
 */
public class AppUpdater extends BroadcastReceiver {

    public interface Progress { void on(int percent, String state); }

    static void download(Context c, String url, Progress p) {
        new Thread(() -> {
            File out = new File(c.getCacheDir(), "siraaj-update.apk");
            try {
                HttpURLConnection con = open(url);
                int total = con.getContentLength();
                try (InputStream in = con.getInputStream(); OutputStream os = new FileOutputStream(out)) {
                    byte[] buf = new byte[64 * 1024];
                    long got = 0; int n, last = -1;
                    while ((n = in.read(buf)) > 0) {
                        os.write(buf, 0, n); got += n;
                        int pc = total > 0 ? (int) (got * 100 / total) : -1;
                        if (pc != last) { last = pc; p.on(pc, "download"); }
                    }
                }
                p.on(100, "install");
                install(c, out);
                p.on(100, "confirm");
            } catch (Exception e) {
                p.on(-1, "error:" + e.getMessage());
            }
        }).start();
    }

    /** GitHub redirects (https → objects.githubusercontent) khud follow karo */
    private static HttpURLConnection open(String url) throws Exception {
        for (int i = 0; i < 6; i++) {
            HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
            con.setInstanceFollowRedirects(false);
            con.setConnectTimeout(20000);
            con.setReadTimeout(60000);
            con.setRequestProperty("User-Agent", "Siraaj-App");
            int code = con.getResponseCode();
            if (code >= 300 && code < 400) { url = con.getHeaderField("Location"); con.disconnect(); continue; }
            if (code != 200) throw new Exception("HTTP " + code);
            return con;
        }
        throw new Exception("Too many redirects");
    }

    private static void install(Context c, File apk) throws Exception {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(c.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(params);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = new FileInputStream(apk); OutputStream os = s.openWrite("siraaj.apk", 0, apk.length())) {
                byte[] buf = new byte[64 * 1024]; int n;
                while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
                s.fsync(os);
            }
            Intent i = new Intent(c, AppUpdater.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pend = PendingIntent.getBroadcast(c, 9911, i, flags);
            s.commit(pend.getIntentSender());
        }
    }

    /** Installer ka jawab — tasdeeq chahiye to Android ki "Update?" screen kholo */
    @Override
    public void onReceive(Context c, Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, -999);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { c.startActivity(confirm); } catch (Exception ignored) {}
            }
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            new Handler(Looper.getMainLooper()).post(() ->
                Toast.makeText(c, "Update nahin hua: " + (msg == null ? status : msg), Toast.LENGTH_LONG).show());
        }
    }
}
