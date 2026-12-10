package com.noorullah.bachao;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.AssetFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.widget.RemoteViews;
import java.io.File;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Random;
import java.util.TimeZone;

/**
 * Bachao ka alarm system: interval yaad-dihani, Durood, subah ki motivation, aur har namaz ki 5 yaad-dihaniyan.
 * Sab setAlarmClock() se — phone ki Clock app wala tareeqa, jo battery saver / Doze mein bhi waqt par chalta hai.
 */
public class AlarmScheduler {
    static final String TAG = "BachaoAlarm";
    static final String PREFS = "bachao_alarm";
    static final String ACTION_INTERVAL = "com.noorullah.bachao.INTERVAL";
    static final String ACTION_DAILY = "com.noorullah.bachao.DAILY";
    static final String ACTION_DUROOD = "com.noorullah.bachao.DUROOD";
    static final String ACTION_PRAYER = "com.noorullah.bachao.PRAYER";
    static final String ACTION_PRAYED = "com.noorullah.bachao.PRAYED";
    static final String ACTION_TEST_PRAYER = "com.noorullah.bachao.TEST_PRAYER";
    static final String ACTION_RAMADAN = "com.noorullah.bachao.RAMADAN";

    static final String CH_ALERT = "bachao_alert_v3";
    static final String CH_VOICE = "bachao_voice_v3";
    static final String CH_QUIET = "bachao_quiet_v3";
    static final String CH_PRAYER = "bachao_prayer_v3";
    static final String CH_PRAYER_VOICE = "bachao_prayer_voice_v3";
    static final String CH_ONGOING = "bachao_ongoing_v3";

    static final int ID_ONGOING = 1, ID_INTERVAL = 2, ID_DAILY = 3, ID_DUROOD = 4, ID_PRAYER = 5;
    static final int RC_INTERVAL = 1001, RC_DAILY = 1002, RC_OPEN = 1003, RC_DUROOD = 1004, RC_PRAYER = 1005, RC_PRAYED = 1006, RC_SOS = 1007, RC_RAMADAN = 1008;
    static final int ID_RAMADAN = 6, ID_AZAN = 7, ID_PUSH = 8;

    static final String[] PRAYERS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    static final int[] OFFSETS = {-10, 0, 15, 30, 45}; // minute: pehle, waqt par, aur 3 baad mein

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /* ---------------------------------------------------------------- content (voice_lines.json) */
    private static JSONObject content;
    static JSONObject content(Context c) {
        if (content != null) return content;
        try (InputStream in = c.getResources().openRawResource(R.raw.voice_lines)) {
            byte[] b = new byte[in.available()];
            int n = in.read(b);
            content = new JSONObject(new String(b, 0, n, "UTF-8"));
        } catch (Exception e) {
            content = new JSONObject();
        }
        return content;
    }

    /* ---------------------------------------------------------------- zubaan (ro / en / ur) */
    static String lang(Context c) { return prefs(c).getString("lang", "ro"); }
    static JSONObject ui(Context c) {
        JSONObject u = content(c).optJSONObject("ui");
        JSONObject r = u == null ? null : u.optJSONObject(lang(c));
        return r == null ? new JSONObject() : r;
    }
    static String uis(Context c, String k, String def) { return ui(c).optString(k, def); }
    /** item ka title/text chuni hui zubaan mein */
    static String[] tr(Context c, JSONObject it) {
        String L = lang(c);
        String t = it.optString("title"), x = it.optString("text");
        if (!"ro".equals(L)) { JSONObject o = it.optJSONObject(L); if (o != null) { t = o.optString("title", t); x = o.optString("text", x); } }
        return new String[]{t, x};
    }
    /** awaaz ka clip: en ke liye v_en_*, warna Urdu v_* */
    static String clipName(Context c, String base) { return "en".equals(lang(c)) ? base.replace("v_", "v_en_") : base; }

    static Uri chime(Context c) {
        return Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + c.getPackageName() + "/" + R.raw.bachao_chime);
    }

    static void createChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        AudioAttributes aa = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        long[] vib = {0, 120, 80, 120};

        NotificationChannel alert = new NotificationChannel(CH_ALERT, "Yaad-dihani (ghanti)", NotificationManager.IMPORTANCE_HIGH);
        alert.setSound(chime(c), aa); alert.enableVibration(true); alert.setVibrationPattern(vib);
        alert.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(alert);

        NotificationChannel voice = new NotificationChannel(CH_VOICE, "Yaad-dihani (Urdu awaaz)", NotificationManager.IMPORTANCE_HIGH);
        voice.setSound(null, null); voice.enableVibration(true); voice.setVibrationPattern(vib);
        voice.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(voice);

        NotificationChannel quiet = new NotificationChannel(CH_QUIET, "Yaad-dihani (khamosh)", NotificationManager.IMPORTANCE_DEFAULT);
        quiet.setSound(null, null); quiet.enableVibration(true); quiet.setVibrationPattern(new long[]{0, 60});
        nm.createNotificationChannel(quiet);

        NotificationChannel prayer = new NotificationChannel(CH_PRAYER, "Namaz yaad-dihani (ghanti)", NotificationManager.IMPORTANCE_HIGH);
        prayer.setSound(chime(c), aa); prayer.enableVibration(true); prayer.setVibrationPattern(new long[]{0, 300, 150, 300});
        prayer.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(prayer);

        NotificationChannel prayerV = new NotificationChannel(CH_PRAYER_VOICE, "Namaz yaad-dihani (Urdu awaaz)", NotificationManager.IMPORTANCE_HIGH);
        prayerV.setSound(null, null); prayerV.enableVibration(true); prayerV.setVibrationPattern(new long[]{0, 300, 150, 300});
        prayerV.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(prayerV);

        NotificationChannel ongoing = new NotificationChannel(CH_ONGOING, "Streak timer (hamesha nazar aaye)", NotificationManager.IMPORTANCE_LOW);
        ongoing.setSound(null, null); ongoing.setShowBadge(false);
        nm.createNotificationChannel(ongoing);
    }

    /* ---------------------------------------------------------------- intents */
    static PendingIntent openApp(Context c, String hash) {
        Intent i = new Intent(c, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (hash != null) i.putExtra("open", hash);
        int rc = hash == null ? RC_OPEN : (RC_OPEN + 100 + Math.abs(hash.hashCode() % 50));
        return PendingIntent.getActivity(c, rc, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static PendingIntent openApp(Context c) { return openApp(c, null); }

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
            if (exactOk) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, openApp(c)), pi);
            else if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.set(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.set(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    static void cancel(Context c, String action, int rc) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(alarmIntent(c, action, rc));
    }

    /* ---------------------------------------------------------------- streak */
    static long start(Context c) {
        long s = prefs(c).getLong("start", 0);
        if (s == 0) { s = System.currentTimeMillis(); prefs(c).edit().putLong("start", s).apply(); }
        return s;
    }

    static String streakText(Context c) {
        long ms = Math.max(0, System.currentTimeMillis() - start(c));
        long d = ms / 86400000L, h = (ms % 86400000L) / 3600000L, m = (ms % 3600000L) / 60000L;
        JSONArray u = ui(c).optJSONArray("units");
        String D = u != null ? u.optString(0, "din") : "din", H = u != null ? u.optString(1, "ghante") : "ghante";
        String M = u != null ? u.optString(2, "min") : "min", MM = u != null ? u.optString(3, "minute") : "minute";
        if (d > 0) return d + " " + D + " " + h + " " + H;
        if (h > 0) return h + " " + H + " " + m + " " + M;
        return m + " " + MM;
    }

    static final int[] GOALS = {1, 3, 7, 14, 21, 30, 40, 60, 90, 180, 365, 730};

    /* ---------------------------------------------------------------- scheduling */
    static void scheduleAll(Context c) {
        createChannels(c);
        scheduleInterval(c);
        scheduleDaily(c);
        scheduleDurood(c);
        schedulePrayer(c);
        scheduleRamadan(c);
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

    static void scheduleDurood(Context c) {
        int min = prefs(c).getInt("duroodEvery", 0);
        cancel(c, ACTION_DUROOD, RC_DUROOD);
        if (min <= 0) { prefs(c).edit().putLong("nextDurood", 0).apply(); return; }
        long at = System.currentTimeMillis() + min * 60000L;
        prefs(c).edit().putLong("nextDurood", at).apply();
        setAlarm(c, at, alarmIntent(c, ACTION_DUROOD, RC_DUROOD));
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

    /* ---------------------------------------------------------------- namaz */
    static boolean hasLocation(Context c) { return prefs(c).contains("lat") && prefs(c).contains("lng"); }

    /** Kisi din ke auqaat (millis): [fajr, sunrise, dhuhr, asr, maghrib, isha] */
    static long[] dayTimes(Context c, Calendar day) {
        SharedPreferences p = prefs(c);
        double lat = Double.parseDouble(p.getString("lat", "33.6844"));
        double lng = Double.parseDouble(p.getString("lng", "73.0479"));
        int asr = p.getInt("asrFactor", 2);
        double fa = Double.parseDouble(p.getString("fajrAngle", "18"));
        double ia = Double.parseDouble(p.getString("ishaAngle", "18"));
        Calendar mid = (Calendar) day.clone();
        mid.set(Calendar.HOUR_OF_DAY, 0); mid.set(Calendar.MINUTE, 0); mid.set(Calendar.SECOND, 0); mid.set(Calendar.MILLISECOND, 0);
        double tz = TimeZone.getDefault().getOffset(mid.getTimeInMillis() + 12 * 3600000L) / 3600000.0;
        double[] h = PrayerTimes.compute(mid.get(Calendar.YEAR), mid.get(Calendar.MONTH) + 1, mid.get(Calendar.DAY_OF_MONTH), lat, lng, tz, fa, ia, asr);
        long[] out = new long[6];
        for (int i = 0; i < 6; i++) out[i] = mid.getTimeInMillis() + Math.round(h[i] * 3600000.0 / 60000.0) * 60000L;
        int ishaMin = p.getInt("ishaMin", 0); // Umm al-Qura: Maghrib ke 90 minute baad
        if (ishaMin > 0) out[5] = out[4] + ishaMin * 60000L;
        try {
            JSONArray off = new JSONArray(p.getString("offsets", "[]")); // har namaz ka ± minute
            for (int i = 0; i < 6 && i < off.length(); i++) out[i] += off.optInt(i, 0) * 60000L;
        } catch (Exception ignored) {}
        return out;
    }

    static String dayKey(Calendar d) { return d.get(Calendar.YEAR) + "-" + (d.get(Calendar.MONTH) + 1) + "-" + d.get(Calendar.DAY_OF_MONTH); }

    static boolean prayed(Context c, String key) {
        try { return new JSONObject(prefs(c).getString("prayed", "{}")).optBoolean(key, false); } catch (Exception e) { return false; }
    }

    static void markPrayed(Context c, String key) {
        try {
            JSONObject o = new JSONObject(prefs(c).getString("prayed", "{}"));
            o.put(key, true);
            // purani entries saaf (sirf 40 rakho)
            if (o.length() > 40) { JSONObject n = new JSONObject(); JSONArray names = o.names(); for (int i = Math.max(0, names.length() - 30); i < names.length(); i++) n.put(names.getString(i), true); o = n; }
            prefs(c).edit().putString("prayed", o.toString()).apply();
        } catch (Exception ignored) {}
    }

    /** Agla namaz event dhoondo aur alarm lagao */
    static void schedulePrayer(Context c) {
        cancel(c, ACTION_PRAYER, RC_PRAYER);
        if (!prefs(c).getBoolean("prayerOn", true) || !hasLocation(c)) { prefs(c).edit().putString("pendingPrayer", "").apply(); return; }
        long now = System.currentTimeMillis();
        JSONObject best = null; long bestAt = Long.MAX_VALUE;
        for (int dd = 0; dd < 2; dd++) {
            Calendar day = Calendar.getInstance(); day.add(Calendar.DAY_OF_YEAR, dd);
            Calendar next = (Calendar) day.clone(); next.add(Calendar.DAY_OF_YEAR, 1);
            long[] t = dayTimes(c, day);
            long nextFajr = dayTimes(c, next)[0];
            long[] starts = {t[0], t[2], t[3], t[4], t[5]};
            long[] ends = {t[1], t[3], t[4], t[5], nextFajr};
            boolean friday = day.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY;
            for (int pi = 0; pi < 5; pi++) {
                String key = dayKey(day) + "-" + PRAYERS[pi];
                for (int oi = 0; oi < OFFSETS.length; oi++) {
                    int o = OFFSETS[oi];
                    long at = starts[pi] + o * 60000L;
                    if (at <= now + 2000 || at >= bestAt) continue;
                    if (o > 0 && (at > ends[pi] - 5 * 60000L || prayed(c, key))) continue;
                    if (o <= 0 && prayed(c, key)) continue;
                    try {
                        JSONObject e = new JSONObject();
                        e.put("p", (friday && pi == 1) ? "jumuah" : PRAYERS[pi]);
                        e.put("kind", o < 0 ? "pre" : (o == 0 ? "at" : "late"));
                        e.put("late", Math.max(0, oi - 2));
                        e.put("key", key);
                        e.put("at", at);
                        e.put("start", starts[pi]);
                        best = e; bestAt = at;
                    } catch (Exception ignored) {}
                }
            }
        }
        if (best == null) return;
        prefs(c).edit().putString("pendingPrayer", best.toString()).putLong("nextPrayer", bestAt).apply();
        setAlarm(c, bestAt, alarmIntent(c, ACTION_PRAYER, RC_PRAYER));
    }


    /* ---------------------------------------------------------------- Ramazan: Sehri / Iftar */
    static boolean isRamadan(Context c, Calendar day) {
        String mode = prefs(c).getString("ramadan", "auto");
        if ("on".equals(mode)) return true;
        if ("off".equals(mode) || Build.VERSION.SDK_INT < 24) return false;
        try {
            android.icu.util.IslamicCalendar ic = new android.icu.util.IslamicCalendar();
            ic.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
            Calendar d = (Calendar) day.clone();
            d.add(Calendar.DAY_OF_YEAR, prefs(c).getInt("hijriAdj", 0));
            ic.setTimeInMillis(d.getTimeInMillis());
            return ic.get(android.icu.util.IslamicCalendar.MONTH) == 8; // 0 = Muharram ... 8 = Ramazan
        } catch (Throwable t) { return false; }
    }

    static void scheduleRamadan(Context c) {
        cancel(c, ACTION_RAMADAN, RC_RAMADAN);
        SharedPreferences p = prefs(c);
        if ("off".equals(p.getString("ramadan", "auto")) || !hasLocation(c)) { p.edit().putLong("nextRamadan", 0).apply(); return; }
        int before = p.getInt("sehriBefore", 45);
        long now = System.currentTimeMillis(), bestAt = Long.MAX_VALUE;
        JSONObject best = null;
        for (int dd = 0; dd < 3; dd++) {
            Calendar day = Calendar.getInstance(); day.add(Calendar.DAY_OF_YEAR, dd);
            if (!isRamadan(c, day)) continue;
            long[] t = dayTimes(c, day);
            long[] ats = {t[0] - before * 60000L, t[0] - 10 * 60000L, t[4] - 10 * 60000L, t[4]};
            String[] ks = {"sehri", "sehri_end", "iftar_pre", "iftar"};
            for (int i = 0; i < 4; i++) {
                if (ats[i] <= now + 2000 || ats[i] >= bestAt) continue;
                try {
                    JSONObject e = new JSONObject();
                    e.put("k", ks[i]); e.put("at", ats[i]); e.put("ref", i < 2 ? t[0] : t[4]);
                    best = e; bestAt = ats[i];
                } catch (Exception ignored) {}
            }
        }
        if (best == null) { p.edit().putLong("nextRamadan", 0).apply(); return; }
        p.edit().putString("pendingRamadan", best.toString()).putLong("nextRamadan", bestAt).apply();
        setAlarm(c, bestAt, alarmIntent(c, ACTION_RAMADAN, RC_RAMADAN));
    }

    static String[] showRamadan(Context c, JSONObject e) {
        createChannels(c);
        String k = e.optString("k"), L = lang(c);
        String tm = fmtTime(e.optLong("ref", System.currentTimeMillis()));
        String title, text;
        boolean en = "en".equals(L), ur = "ur".equals(L);
        switch (k) {
            case "sehri":
                title = en ? "🌙 Wake up for Suhoor" : (ur ? "🌙 سحری کے لیے اٹھیں" : "🌙 Sehri ke liye uthein");
                text = (en ? "Suhoor ends at " : (ur ? "سحری کا وقت ختم: " : "Sehri ka waqt khatam: ")) + tm + (en ? " — there is blessing in suhoor." : (ur ? " — سحری میں برکت ہے۔" : " — Sehri mein barkat hai."));
                break;
            case "sehri_end":
                title = en ? "⏳ 10 minutes of Suhoor left" : (ur ? "⏳ سحری کے 10 منٹ باقی" : "⏳ Sehri ke 10 minute baqi");
                text = (en ? "Fajr / Imsak at " : (ur ? "فجر / امساک: " : "Fajr / Imsak: ")) + tm + (en ? ". Make your intention for the fast." : (ur ? "۔ روزے کی نیت کر لیں۔" : ". Roze ki niyyat kar lein."));
                break;
            case "iftar_pre":
                title = en ? "🍽️ Iftar in 10 minutes" : (ur ? "🍽️ افطار میں 10 منٹ" : "🍽️ Iftar mein 10 minute");
                text = (en ? "Maghrib at " : (ur ? "مغرب: " : "Maghrib: ")) + tm + (en ? " — the dua of a fasting person is accepted." : (ur ? " — روزہ دار کی دعا رد نہیں ہوتی۔" : " — roze daar ki dua radd nahin hoti."));
                break;
            default:
                title = en ? "🌅 Time for Iftar" : (ur ? "🌅 افطار کا وقت" : "🌅 Iftar ka waqt");
                text = "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ  •  " + tm;
        }
        String[] plan = soundPlan(c, null);
        NotificationCompat.Builder b = base(c, CH_PRAYER_VOICE, title, text, k.startsWith("sehri") ? "card_fajr" : "card_maghrib", 0xFFE0B04A);
        b.setCategory(NotificationCompat.CATEGORY_ALARM);
        return notify(c, ID_RAMADAN, b) ? plan : null;
    }

    /** Admin ka "abhi bhejein" paigham (background mein mila) */
    static void showPush(Context c, String title, String text) {
        createChannels(c);
        NotificationCompat.Builder b = base(c, CH_VOICE, title, text, "card_17", 0xFFE0B04A);
        notify(c, ID_PUSH, b);
    }

    static boolean azanReady(Context c) {
        return prefs(c).getBoolean("azan", false) && new File(c.getFilesDir(), "custom_azan").exists() && soundAllowed(c);
    }

    /* ---------------------------------------------------------------- voice (5 second Urdu paigham) */
    static int rawId(Context c, String name) { return c.getResources().getIdentifier(name, "raw", c.getPackageName()); }

    /** awaaz chal sakti hai? (silent/vibrate ya call ke dauran nahin) */
    static boolean soundAllowed(Context c) {
        if (!prefs(c).getBoolean("sound", true)) return false;
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return false;
        if (am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return false;
        return am.getMode() == AudioManager.MODE_NORMAL;
    }
    static File customTone(Context c) { return new File(c.getFilesDir(), "custom_tone"); }
    /** Tone + (ikhtiyari) 5 second awaaz. null = kuch nahin bajana */
    static String[] soundPlan(Context c, String clip) {
        if (!soundAllowed(c)) return null;
        String tone = prefs(c).getString("tone", "noor");
        String t = null;
        if ("custom".equals(tone)) { if (customTone(c).exists()) t = customTone(c).getAbsolutePath(); }
        else if (!"none".equals(tone)) { if (rawId(c, "tone_" + tone) != 0) t = "tone_" + tone; else t = "tone_noor"; }
        String v = (clip != null && prefs(c).getBoolean("voice", true) && rawId(c, clip) != 0) ? clip : null;
        if (t == null && v == null) return null;
        return new String[]{t, v};
    }

    static void playVoice(Context c, String clip, BroadcastReceiver.PendingResult pr) { playPlan(c, new String[]{null, clip}, pr); }

    static void playPlan(Context c, String[] plan, BroadcastReceiver.PendingResult pr) {
        final Context app = c.getApplicationContext();
        final Handler h = new Handler(Looper.getMainLooper());
        final boolean[] done = {false};
        final AudioManager am = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE);
        final Object[] focus = {null};
        final java.util.List<String> q = new java.util.ArrayList<>();
        if (plan != null) for (String x : plan) if (x != null) q.add(x);
        final Runnable finish = () -> {
            if (done[0]) return; done[0] = true;
            try { if (am != null) { if (Build.VERSION.SDK_INT >= 26 && focus[0] != null) am.abandonAudioFocusRequest((AudioFocusRequest) focus[0]); else am.abandonAudioFocus(null); } } catch (Exception ignored) {}
            if (pr != null) pr.finish();
        };
        if (q.isEmpty()) { finish.run(); return; }
        final AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        try {
            if (am != null) {
                if (Build.VERSION.SDK_INT >= 26) { AudioFocusRequest fr = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attrs).build(); focus[0] = fr; am.requestAudioFocus(fr); }
                else am.requestAudioFocus(null, AudioManager.STREAM_NOTIFICATION, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
            }
        } catch (Exception ignored) {}
        final Runnable[] next = new Runnable[1];
        next[0] = () -> {
            if (done[0]) return;
            if (q.isEmpty()) { finish.run(); return; }
            String item = q.remove(0);
            try {
                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(attrs);
                if (item.startsWith("/")) mp.setDataSource(item);
                else { AssetFileDescriptor afd = app.getResources().openRawResourceFd(rawId(app, item)); mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength()); afd.close(); }
                mp.setOnCompletionListener(m -> { m.release(); h.postDelayed(next[0], 250); });
                mp.setOnErrorListener((m, w, x) -> { m.release(); next[0].run(); return true; });
                mp.prepare(); mp.start();
                Log.i(TAG, "voice playing " + item);
            } catch (Exception e) { Log.i(TAG, "voice error " + item + " " + e); next[0].run(); }
        };
        next[0].run();
        h.postDelayed(finish, 16000);
    }

    /* ---------------------------------------------------------------- notification builder */
    static Bitmap card(Context c, String name) {
        int id = c.getResources().getIdentifier(name, "drawable", c.getPackageName());
        if (id == 0) return null;
        try {
            Bitmap full = BitmapFactory.decodeResource(c.getResources(), id);
            if (full == null) return null;
            Bitmap small = Bitmap.createScaledBitmap(full, 640, 320, true);
            if (small != full) full.recycle();
            return small;
        } catch (Throwable t) { return null; }
    }

    static NotificationCompat.Builder base(Context c, String channel, String title, String text, String cardName, int color) {
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_stat_bachao)
                .setColor(color)
                .setContentTitle(title)
                .setContentText(text)
                .setSubText("🔥 " + streakText(c))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(openApp(c));
        Bitmap bmp = cardName == null ? null : card(c, cardName);
        try {
            // Rangeen, nazar khinchne wala design (bada sunehra title + tasveeri background)
            RemoteViews small = new RemoteViews(c.getPackageName(), R.layout.notif_small);
            small.setTextViewText(R.id.n_title, title);
            small.setTextViewText(R.id.n_text, text);
            RemoteViews big = new RemoteViews(c.getPackageName(), R.layout.notif_big);
            big.setTextViewText(R.id.n_title_b, title);
            big.setTextViewText(R.id.n_text_b, text);
            big.setTextViewText(R.id.n_foot, "🪔 Siraaj  •  🔥 " + streakText(c));
            if (bmp != null) big.setImageViewBitmap(R.id.n_img, bmp);
            b.setCustomContentView(small).setCustomBigContentView(big).setCustomHeadsUpContentView(small)
             .setStyle(new NotificationCompat.DecoratedCustomViewStyle());
        } catch (Throwable t) {
            if (bmp != null) b.setStyle(new NotificationCompat.BigPictureStyle().bigPicture(bmp).setSummaryText(text));
            else b.setStyle(new NotificationCompat.BigTextStyle().bigText(text));
        }
        return b;
    }

    static int pickIndex(Context c, String key, int n) {
        if (n <= 0) return 0;
        int last = prefs(c).getInt("last_" + key, -1);
        int i = new Random().nextInt(n);
        if (n > 1 && i == last) i = (i + 1) % n;
        prefs(c).edit().putInt("last_" + key, i).apply();
        return i;
    }

    static boolean notify(Context c, int id, NotificationCompat.Builder b) {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return false;
        try { NotificationManagerCompat.from(c).notify(id, b.build()); return true; } catch (SecurityException e) { return false; }
    }

    static boolean canNotify(Context c) { return NotificationManagerCompat.from(c).areNotificationsEnabled(); }

    /** Interval yaad-dihani. Return: kya bajana hai (tone, awaaz) ya null */
    static String[] showInterval(Context c) {
        createChannels(c);
        String title, text, cardName, clip = null;
        JSONArray remote = null;
        try { remote = new JSONArray(prefs(c).getString("remote", "[]")); } catch (Exception ignored) {}
        if (remote != null && remote.length() > 0 && new Random().nextInt(100) < 35) {
            JSONObject r = remote.optJSONObject(new Random().nextInt(remote.length()));
            title = r.optString("title", "🪔 Siraaj"); text = r.optString("text", "");
            cardName = "card_" + (1 + new Random().nextInt(16));
        } else {
            JSONArray arr = content(c).optJSONArray("remind");
            int n = arr == null ? 0 : arr.length();
            int i = pickIndex(c, "remind", n);
            JSONObject it = arr == null ? null : arr.optJSONObject(i);
            String[] tx = it != null ? tr(c, it) : new String[]{"🪔 Allah dekh raha hai", "Gunah se bachiye"};
            title = tx[0]; text = tx[1];
            cardName = it != null ? "card_" + it.optInt("card", 1) : null;
            clip = clipName(c, "v_remind_" + (i + 1));
        }
        String[] plan = soundPlan(c, clip);
        boolean vibOnly = !prefs(c).getBoolean("sound", true);
        NotificationCompat.Builder b = base(c, vibOnly ? CH_QUIET : CH_VOICE, title, text, cardName, 0xFF0F5C4D);
        b.addAction(0, uis(c, "sos", "🆘 SOS"), openApp(c, "sos"));
        b.addAction(0, uis(c, "story", "📖"), openApp(c, "story"));
        return notify(c, ID_INTERVAL, b) ? plan : null;
    }

    static String[] showDurood(Context c) {
        createChannels(c);
        JSONArray arr = content(c).optJSONArray("durood");
        int n = arr == null ? 0 : arr.length();
        int i = pickIndex(c, "durood", n);
        JSONObject it = arr == null ? null : arr.optJSONObject(i);
        String[] tx = it != null ? tr(c, it) : new String[]{"🌹 Durood Sharif", "Allahumma salli ala Muhammad"};
        String[] plan = soundPlan(c, clipName(c, "v_durood_" + (i + 1)));
        NotificationCompat.Builder b = base(c, prefs(c).getBoolean("sound", true) ? CH_VOICE : CH_QUIET, tx[0], tx[1], "card_17", 0xFFE0B04A);
        return notify(c, ID_DUROOD, b) ? plan : null;
    }

    static String[] showDaily(Context c) {
        createChannels(c);
        JSONArray arr = content(c).optJSONArray("morning");
        int n = arr == null ? 0 : arr.length();
        Calendar now = Calendar.getInstance();
        int i = now.get(Calendar.HOUR_OF_DAY) < 11 ? 0 : 1 + new Random().nextInt(Math.max(1, n - 1));
        if (i >= n) i = 0;
        JSONObject it = arr == null ? null : arr.optJSONObject(i);
        String[] tx = it != null ? tr(c, it) : new String[]{"☀️ Siraaj", ""};
        String[] plan = soundPlan(c, clipName(c, "v_morning_" + (i + 1)));
        NotificationCompat.Builder b = base(c, CH_VOICE, tx[0], tx[1], it != null ? "card_" + it.optInt("card", 18) : null, 0xFFE0B04A);
        return notify(c, ID_DAILY, b) ? plan : null;
    }

    static String fmtTime(long ms) {
        Calendar k = Calendar.getInstance(); k.setTimeInMillis(ms);
        int h = k.get(Calendar.HOUR_OF_DAY), m = k.get(Calendar.MINUTE);
        return (h % 12 == 0 ? 12 : h % 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM");
    }

    static String[] showPrayer(Context c, JSONObject e) {
        createChannels(c);
        JSONObject P = content(c).optJSONObject("prayer");
        if (P == null) P = new JSONObject();
        String L = lang(c);
        JSONObject Q = "en".equals(L) ? P.optJSONObject("en") : ("ur".equals(L) ? P.optJSONObject("ur_txt") : P);
        if (Q == null) Q = P;
        String p = e.optString("p", "dhuhr"), kind = e.optString("kind", "at");
        String name = Q.optJSONObject("names") != null ? Q.optJSONObject("names").optString(p, p) : p;
        String title, text, clip;
        if ("pre".equals(kind)) {
            title = Q.optString("pre_title", P.optString("pre_title")).replace("{n}", name);
            text = Q.optString("pre_text", P.optString("pre_text")).replace("{n}", name);
            clip = "v_pre_" + ("jumuah".equals(p) ? "dhuhr" : p);
        } else if ("at".equals(kind)) {
            title = Q.optString("at_title", P.optString("at_title")).replace("{n}", name);
            text = "fajr".equals(p) ? Q.optString("fajr_at_text", P.optString("fajr_at_text")) : ("jumuah".equals(p) ? Q.optString("jumuah_at_text", P.optString("jumuah_at_text")) : Q.optString("at_text", P.optString("at_text")));
            clip = "v_at_" + p;
        } else {
            JSONArray late = Q.optJSONArray("late"); if (late == null) late = P.optJSONArray("late");
            int li = Math.min(e.optInt("late", 0), late == null ? 0 : late.length() - 1);
            JSONObject l = late == null ? null : late.optJSONObject(li);
            title = l != null ? l.optString("title").replace("{n}", name) : name;
            text = l != null ? l.optString("text") : "";
            clip = "v_late_" + (li + 1);
        }
        text = text + "  •  " + uis(c, "time", "Waqt") + ": " + fmtTime(e.optLong("start", System.currentTimeMillis()));
        String[] plan = soundPlan(c, clipName(c, clip));
        NotificationCompat.Builder b = base(c, CH_PRAYER_VOICE, title, text, "card_" + p, 0xFF13836C);
        b.setCategory(NotificationCompat.CATEGORY_ALARM);
        Intent done = new Intent(c, AlarmReceiver.class);
        done.setAction(ACTION_PRAYED);
        done.putExtra("key", e.optString("key"));
        PendingIntent dpi = PendingIntent.getBroadcast(c, RC_PRAYED, done, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        b.addAction(0, uis(c, "prayed", "✅ Padh li"), dpi);
        b.addAction(0, uis(c, "method", "🕌"), openApp(c, "namaz"));
        return notify(c, ID_PRAYER, b) ? plan : null;
    }

    /** Test ke liye: agli namaz ka "waqt ho gaya" abhi dikhao */
    static String[] showPrayerTest(Context c) {
        try {
            JSONObject e = new JSONObject();
            long[] t = dayTimes(c, Calendar.getInstance());
            e.put("p", "asr"); e.put("kind", "at"); e.put("key", "test"); e.put("start", t[3]); e.put("late", 0);
            return showPrayer(c, e);
        } catch (Exception ex) { return null; }
    }

    /** Notification bar mein hamesha: chalta hua timer + target progress + agli namaz */
    static void updateOngoing(Context c) {
        try { SiraajWidget.updateAll(c); } catch (Throwable ignored) {}
        NotificationManagerCompat nm = NotificationManagerCompat.from(c);
        if (!prefs(c).getBoolean("ongoing", true) || !canNotify(c)) { nm.cancel(ID_ONGOING); return; }
        createChannels(c);
        long s = start(c);
        double days = (System.currentTimeMillis() - s) / 86400000.0;
        int goal = GOALS[GOALS.length - 1], prev = 0;
        for (int g : GOALS) { if (g > days) { goal = g; break; } prev = g; }
        int pct = (int) Math.max(0, Math.min(100, (days - prev) / (goal - prev) * 100));
        String sub = "🎯 " + goal + " " + uis(c, "target", "din ka target") + ": " + pct + "%";
        String nextP = nextPrayerLine(c);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH_ONGOING)
                .setSmallIcon(R.drawable.ic_stat_bachao)
                .setColor(0xFF0F5C4D)
                .setContentTitle("🔥 " + uis(c, "streak", "Saaf streak") + ": " + streakText(c))
                .setContentText(nextP != null ? nextP : uis(c, "watch", "Allah dekh raha hai — mazboot rahiye 🤍"))
                .setSubText(sub)
                .setWhen(s)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setProgress(100, pct, false)
                .setOngoing(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(openApp(c))
                .addAction(0, uis(c, "sos", "🆘 SOS"), openApp(c, "sos"));
        try { nm.notify(ID_ONGOING, b.build()); } catch (SecurityException ignored) {}
    }

    static String nextPrayerLine(Context c) {
        if (!hasLocation(c) || !prefs(c).getBoolean("prayerOn", true)) return null;
        try {
            long now = System.currentTimeMillis();
            String L = lang(c);
            String[] names = "ur".equals(L) ? new String[]{"فجر", "ظہر", "عصر", "مغرب", "عشاء"} : ("en".equals(L) ? new String[]{"Fajr", "Dhuhr", "'Asr", "Maghrib", "'Isha"} : new String[]{"Fajr", "Zuhr", "Asr", "Maghrib", "Isha"});
            for (int dd = 0; dd < 2; dd++) {
                Calendar day = Calendar.getInstance(); day.add(Calendar.DAY_OF_YEAR, dd);
                long[] t = dayTimes(c, day);
                long[] st = {t[0], t[2], t[3], t[4], t[5]};
                for (int i = 0; i < 5; i++) if (st[i] > now) {
                    String n = (i == 1 && day.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY) ? ("ur".equals(L) ? "جمعہ" : "Jumu'ah") : names[i];
                    return "🕌 " + uis(c, "next", "Agli namaz") + ": " + n + " " + fmtTime(st[i]);
                }
            }
        } catch (Exception ignored) {}
        return null;
    }
}
