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
}
