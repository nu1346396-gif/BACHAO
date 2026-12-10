package com.noorullah.bachao;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        installCrashLog();
        registerPlugin(BachaoAlarmPlugin.class);
        super.onCreate(savedInstanceState);
        // Har dafa app khulne par alarms pakke kar do
        try { AlarmScheduler.scheduleAll(this); } catch (Exception ignored) {}
    }

    /** App crash ho to wajah phone mein mehfooz (sirf user khud "Masla report karein" se bhej sakta hai) */
    private void installCrashLog() {
        final java.io.File f = new java.io.File(getFilesDir(), "crash.txt");
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((th, ex) -> {
            try {
                java.io.StringWriter sw = new java.io.StringWriter();
                ex.printStackTrace(new java.io.PrintWriter(sw));
                String head = "\n=== " + new java.util.Date() + " | Android " + android.os.Build.VERSION.RELEASE + " | " + android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL + " ===\n";
                String body = sw.toString(); if (body.length() > 6000) body = body.substring(0, 6000);
                if (f.length() > 30000) f.delete();
                java.io.FileWriter w = new java.io.FileWriter(f, true); w.write(head + body); w.close();
            } catch (Throwable ignored) {}
            if (prev != null) prev.uncaughtException(th, ex);
        });
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        // notification button se app khuli: JS ko batao kahan jana hai
        String t = intent.getStringExtra("open");
        if (t != null && getBridge() != null) {
            final String js = "window.bachaoOpen && window.bachaoOpen('" + t.replaceAll("[^a-z]", "") + "')";
            getBridge().getWebView().post(() -> getBridge().getWebView().evaluateJavascript(js, null));
        }
    }
}
