package com.noorullah.bachao;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import androidx.core.app.NotificationManagerCompat;

import org.json.JSONObject;

/**
 * Alarm bajne par: notification + 5 second Urdu awaaz, phir agla alarm.
 * Phone restart / app update / time change par sab alarms dobara lagata hai.
 */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction() == null ? "" : intent.getAction();
        Log.i(AlarmScheduler.TAG, "fired " + a);
        String[] clip = null;
        try {
            switch (a) {
                case AlarmScheduler.ACTION_INTERVAL:
                    clip = AlarmScheduler.showInterval(c);
                    AlarmScheduler.scheduleInterval(c);
                    break;
                case AlarmScheduler.ACTION_DUROOD:
                    clip = AlarmScheduler.showDurood(c);
                    AlarmScheduler.scheduleDurood(c);
                    break;
                case AlarmScheduler.ACTION_DAILY:
                    clip = AlarmScheduler.showDaily(c);
                    AlarmScheduler.scheduleDaily(c);
                    break;
                case AlarmScheduler.ACTION_PRAYER: {
                    String pend = AlarmScheduler.prefs(c).getString("pendingPrayer", "");
                    if (pend != null && !pend.isEmpty()) {
                        JSONObject e = new JSONObject(pend);
                        long at = e.optLong("at", 0);
                        boolean fresh = Math.abs(System.currentTimeMillis() - at) < 30 * 60000L;
                        if (fresh && !AlarmScheduler.prayed(c, e.optString("key"))) {
                            clip = AlarmScheduler.showPrayer(c, e);
                            // waqt par: poori azaan (agar user ne apni azaan file lagayi ho)
                            if ("at".equals(e.optString("kind")) && AlarmScheduler.azanReady(c)) {
                                try { AzanService.start(c); clip = null; } catch (Exception ex) { Log.i(AlarmScheduler.TAG, "azan " + ex); }
                            }
                        }
                    }
                    AlarmScheduler.schedulePrayer(c);
                    break;
                }
                case AlarmScheduler.ACTION_PRAYED: {
                    String key = intent.getStringExtra("key");
                    if (key != null) AlarmScheduler.markPrayed(c, key);
                    NotificationManagerCompat.from(c).cancel(AlarmScheduler.ID_PRAYER);
                    AlarmScheduler.schedulePrayer(c);
                    Log.i(AlarmScheduler.TAG, "prayed " + key);
                    break;
                }
                case AlarmScheduler.ACTION_RAMADAN: {
                    String pend = AlarmScheduler.prefs(c).getString("pendingRamadan", "");
                    if (pend != null && !pend.isEmpty()) {
                        JSONObject e = new JSONObject(pend);
                        if (Math.abs(System.currentTimeMillis() - e.optLong("at", 0)) < 30 * 60000L) clip = AlarmScheduler.showRamadan(c, e);
                    }
                    AlarmScheduler.scheduleRamadan(c);
                    break;
                }
                case AlarmScheduler.ACTION_TEST_PRAYER:
                    clip = AlarmScheduler.showPrayerTest(c);
                    break;
                default: // BOOT_COMPLETED, MY_PACKAGE_REPLACED, TIME_SET, TIMEZONE_CHANGED, QUICKBOOT
                    AlarmScheduler.scheduleAll(c);
            }
            AlarmScheduler.updateOngoing(c);
        } catch (Exception ex) {
            Log.i(AlarmScheduler.TAG, "receiver error " + ex);
            try { AlarmScheduler.scheduleAll(c); } catch (Exception ignored) {}
        }
        try { ShieldService.watchdog(c); } catch (Throwable ignored) {}
        boolean fetch = RemoteSync.due(c);
        if (clip != null) {
            PendingResult pr = goAsync();
            AlarmScheduler.playPlan(c, clip, pr); // tone + 5 second awaaz
            if (fetch) RemoteSync.run(c, null);
        } else if (fetch) {
            RemoteSync.run(c, goAsync()); // admin ki tabdeeliyan background mein
        }
    }
}
