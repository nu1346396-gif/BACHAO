package com.noorullah.bachao;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;

import java.util.Calendar;
import java.util.Random;

/**
 * Alarm clock ki tarah kaam karne wala scheduler.
 * setAlarmClock() Doze/battery saver mein bhi waqt par chalta hai (phone ki Clock app wala tareeqa).
 */
public class AlarmScheduler {
    static final String PREFS = "bachao_alarm";
    static final String ACTION_INTERVAL = "com.noorullah.bachao.INTERVAL";
    static final String ACTION_DAILY = "com.noorullah.bachao.DAILY";

    static final String CH_ALERT = "bachao_alert_v2";
    static final String CH_QUIET = "bachao_quiet_v2";
    static final String CH_MORNING = "bachao_morning_v2";
    static final String CH_ONGOING = "bachao_ongoing_v2";

    static final int ID_ONGOING = 1;
    static final int ID_INTERVAL = 2;
    static final int ID_DAILY = 3;

    static final int RC_INTERVAL = 1001;
    static final int RC_DAILY = 1002;
    static final int RC_OPEN = 1003;

    static final String[] DEFAULT_MSGS = {
        "Allah dekh raha hai — aap mazboot hain",
        "Ek pal ki lazzat, lambi sharmindagi. Ruk jaiye",
        "Aap ki streak qeemti hai — use bachaiye",
        "Khwahish aaye to app khol kar SOS dabaiye",
        "Nekiyan buraiyon ko mita deti hain (Hud 11:114)",
        "Allah ki rehmat se kabhi mayoos na hon (Zumar 39:53)"
    };
    static final String[] DEFAULT_MORNING = {
        "Subah bakhair! Aaj ka din Allah ke naam — nigah aur dil ki hifazat",
        "Naya din, naya mauqa. Fajr ki tarah apna din bhi roshan kijiye"
    };

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static Uri chime(Context c) {
        return Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + c.getPackageName() + "/" + R.raw.bachao_chime);
    }

    static void createChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        AudioAttributes aa = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();

        NotificationChannel alert = new NotificationChannel(CH_ALERT, "Yaad-dihani (awaaz ke saath)", NotificationManager.IMPORTANCE_HIGH);
        alert.setSound(chime(c), aa);
        alert.enableVibration(true);
        alert.setVibrationPattern(new long[]{0, 120, 80, 120});
        alert.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(alert);

        NotificationChannel quiet = new NotificationChannel(CH_QUIET, "Yaad-dihani (khamosh)", NotificationManager.IMPORTANCE_DEFAULT);
        quiet.setSound(null, null);
        quiet.enableVibration(true);
        quiet.setVibrationPattern(new long[]{0, 60});
        nm.createNotificationChannel(quiet);

        NotificationChannel morning = new NotificationChannel(CH_MORNING, "Subah/rozana motivation", NotificationManager.IMPORTANCE_HIGH);
        morning.setSound(chime(c), aa);
        morning.enableVibration(true);
        nm.createNotificationChannel(morning);

        NotificationChannel ongoing = new NotificationChannel(CH_ONGOING, "Streak timer (hamesha nazar aaye)", NotificationManager.IMPORTANCE_LOW);
        ongoing.setSound(null, null);
        ongoing.setShowBadge(false);
        nm.createNotificationChannel(ongoing);
    }

    static PendingIntent openApp(Context c) {
        Intent i = new Intent(c, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, RC_OPEN, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent alarmIntent(Context c, String action, int rc) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.setAction(action);
        return PendingIntent.getBroadcast(c, rc, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void setAlarm(Context c, long at, PendingIntent pi) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        boolean exactOk = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        try {
            if (exactOk) {
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, openApp(c)), pi);
            } else if (Build.VERSION.SDK_INT >= 23) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (SecurityException e) {
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.set(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    static void cancel(Context c, String action, int rc) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(alarmIntent(c, action, rc));
    }

    static long start(Context c) {
        long s = prefs(c).getLong("start", 0);
        if (s == 0) { s = System.currentTimeMillis(); prefs(c).edit().putLong("start", s).apply(); }
        return s;
    }

    static String streakText(Context c) {
        long ms = Math.max(0, System.currentTimeMillis() - start(c));
        long d = ms / 86400000L, h = (ms % 86400000L) / 3600000L, m = (ms % 3600000L) / 60000L;
        if (d > 0) return d + " din " + h + " ghante " + m + " min";
        if (h > 0) return h + " ghante " + m + " min";
        return m + " minute";
    }

    static String pick(Context c, String key, String[] fallback) {
        try {
            JSONArray a = new JSONArray(prefs(c).getString(key, "[]"));
            if (a.length() > 0) return a.getString(new Random().nextInt(a.length()));
        } catch (Exception ignored) {}
        return fallback[new Random().nextInt(fallback.length)];
    }

    /** Sab alarms dobara lagao (app khulne, settings badalne, phone restart par) */
    static void scheduleAll(Context c) {
        createChannels(c);
        scheduleInterval(c);
        scheduleDaily(c);
        updateOngoing(c);
    }

    static void scheduleInterval(Context c) {
        int min = prefs(c).getInt("interval", 0);
        cancel(c, ACTION_INTERVAL, RC_INTERVAL);
        if (min <= 0) { prefs(c).edit().putLong("nextInterval", 0).apply(); return; }
        long at = System.currentTimeMillis() + min * 60000L;
        prefs(c).edit().putLong("nextInterval", at).apply();
        setAlarm(c, at, alarmIntent(c, ACTION_INTERVAL, RC_INTERVAL));
    }

    static void scheduleDaily(Context c) {
        cancel(c, ACTION_DAILY, RC_DAILY);
        long best = Long.MAX_VALUE;
        try {
            JSONArray a = new JSONArray(prefs(c).getString("times", "[]"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < a.length(); i++) {
                String[] p = a.getString(i).split(":");
                Calendar cal = Calendar.getInstance();
                cal.set(Calendar.HOUR_OF_DAY, Integer.parseInt(p[0]));
                cal.set(Calendar.MINUTE, Integer.parseInt(p[1]));
                cal.set(Calendar.SECOND, 0);
                cal.set(Calendar.MILLISECOND, 0);
                if (cal.getTimeInMillis() <= now + 1000) cal.add(Calendar.DAY_OF_YEAR, 1);
                best = Math.min(best, cal.getTimeInMillis());
            }
        } catch (Exception ignored) {}
        if (best == Long.MAX_VALUE) { prefs(c).edit().putLong("nextDaily", 0).apply(); return; }
        prefs(c).edit().putLong("nextDaily", best).apply();
        setAlarm(c, best, alarmIntent(c, ACTION_DAILY, RC_DAILY));
    }

    static boolean canNotify(Context c) {
        return NotificationManagerCompat.from(c).areNotificationsEnabled();
    }

    static void showInterval(Context c) {
        if (!canNotify(c)) return;
        createChannels(c);
        boolean sound = prefs(c).getBoolean("sound", true);
        String msg = pick(c, "messages", DEFAULT_MSGS);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, sound ? CH_ALERT : CH_QUIET)
                .setSmallIcon(R.drawable.ic_stat_bachao)
                .setColor(0xFF0F5C4D)
                .setContentTitle("🌙 " + streakText(c) + " — MashaAllah")
                .setContentText(msg)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(msg))
                .setPriority(sound ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(false)
                .setAutoCancel(true)
                .setContentIntent(openApp(c));
        if (sound && Build.VERSION.SDK_INT < 26) b.setSound(chime(c));
        try { NotificationManagerCompat.from(c).notify(ID_INTERVAL, b.build()); } catch (SecurityException ignored) {}
    }

    static void showDaily(Context c) {
        if (!canNotify(c)) return;
        createChannels(c);
        String msg = pick(c, "morning", DEFAULT_MORNING);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH_MORNING)
                .setSmallIcon(R.drawable.ic_stat_bachao)
                .setColor(0xFFE0B04A)
                .setContentTitle("☀️ Bachao — " + streakText(c) + " ki streak")
                .setContentText(msg)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(msg))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(openApp(c));
        if (Build.VERSION.SDK_INT < 26) b.setSound(chime(c));
        try { NotificationManagerCompat.from(c).notify(ID_DAILY, b.build()); } catch (SecurityException ignored) {}
    }

    /** Notification bar mein hamesha chalta hua timer (kitna waqt guzra) */
    static void updateOngoing(Context c) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(c);
        if (!prefs(c).getBoolean("ongoing", true) || !canNotify(c)) { nm.cancel(ID_ONGOING); return; }
        createChannels(c);
        long s = start(c);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH_ONGOING)
                .setSmallIcon(R.drawable.ic_stat_bachao)
                .setColor(0xFF0F5C4D)
                .setContentTitle("🔥 Saaf streak: " + streakText(c))
                .setContentText("Allah dekh raha hai — mazboot rahiye 🤍")
                .setWhen(s)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setOngoing(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(openApp(c));
        try { nm.notify(ID_ONGOING, b.build()); } catch (SecurityException ignored) {}
    }
}
