package com.noorullah.bachao;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/** Alarm bajne par notification dikhata hai aur agla alarm laga deta hai. Phone restart ke baad bhi sab alarms wapas lagata hai. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction() == null ? "" : intent.getAction();
        Log.i("BachaoAlarm", "fired " + a);
        switch (a) {
            case AlarmScheduler.ACTION_INTERVAL:
                AlarmScheduler.showInterval(c);
                AlarmScheduler.scheduleInterval(c);
                AlarmScheduler.updateOngoing(c);
                break;
            case AlarmScheduler.ACTION_DAILY:
                AlarmScheduler.showDaily(c);
                AlarmScheduler.scheduleDaily(c);
                AlarmScheduler.updateOngoing(c);
                break;
            default: // BOOT_COMPLETED, MY_PACKAGE_REPLACED, TIME_SET, TIMEZONE_CHANGED, QUICKBOOT
                AlarmScheduler.scheduleAll(c);
        }
    }
}
