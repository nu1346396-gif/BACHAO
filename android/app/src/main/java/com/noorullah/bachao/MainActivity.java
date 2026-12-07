package com.noorullah.bachao;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BachaoAlarmPlugin.class);
        super.onCreate(savedInstanceState);
        // Har dafa app khulne par alarms pakke kar do
        try { AlarmScheduler.scheduleAll(this); } catch (Exception ignored) {}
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
