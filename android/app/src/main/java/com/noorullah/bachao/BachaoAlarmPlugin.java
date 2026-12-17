package com.noorullah.bachao;

import android.app.AlarmManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import org.json.JSONArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JavaScript (app) aur Android alarm system ke darmiyan pul */
@CapacitorPlugin(name = "BachaoAlarm")
public class BachaoAlarmPlugin extends Plugin {

    @PluginMethod
    public void configure(PluginCall call) {
        Context c = getContext();
        android.content.SharedPreferences.Editor e = AlarmScheduler.prefs(c).edit();
        if (call.hasOption("interval")) e.putInt("interval", call.getInt("interval", 0));
        if (call.hasOption("start")) {
            Double s = call.getDouble("start");
            if (s != null) e.putLong("start", s.longValue());
        }
        if (call.hasOption("sound")) e.putBoolean("sound", call.getBoolean("sound", true));
        if (call.hasOption("ongoing")) e.putBoolean("ongoing", call.getBoolean("ongoing", true));
        if (call.hasOption("voice")) e.putBoolean("voice", call.getBoolean("voice", true));
        if (call.hasOption("lang")) e.putString("lang", call.getString("lang", "ro"));
        if (call.hasOption("tone")) e.putString("tone", call.getString("tone", "noor"));
        JSONArray remote = call.getArray("remote");
        if (remote != null) e.putString("remote", remote.toString());
        if (call.hasOption("duroodEvery")) e.putInt("duroodEvery", call.getInt("duroodEvery", 0));
        if (call.hasOption("prayerOn")) e.putBoolean("prayerOn", call.getBoolean("prayerOn", true));
        if (call.hasOption("asrFactor")) e.putInt("asrFactor", call.getInt("asrFactor", 2));
        if (call.hasOption("fajrAngle")) e.putString("fajrAngle", String.valueOf(call.getDouble("fajrAngle")));
        if (call.hasOption("ishaAngle")) e.putString("ishaAngle", String.valueOf(call.getDouble("ishaAngle")));
        if (call.hasOption("lat") && call.hasOption("lng")) {
            Double la = call.getDouble("lat"), lo = call.getDouble("lng");
            if (la != null && lo != null) { e.putString("lat", String.valueOf(la)); e.putString("lng", String.valueOf(lo)); }
        }
        if (call.hasOption("ishaMin")) e.putInt("ishaMin", call.getInt("ishaMin", 0));
        JSONArray offs = call.getArray("offsets");
        if (offs != null) e.putString("offsets", offs.toString());
        if (call.hasOption("azan")) e.putBoolean("azan", call.getBoolean("azan", false));
        if (call.hasOption("ramadan")) e.putString("ramadan", call.getString("ramadan", "auto"));
        if (call.hasOption("sehriBefore")) e.putInt("sehriBefore", call.getInt("sehriBefore", 45));
        if (call.hasOption("hijriAdj")) e.putInt("hijriAdj", call.getInt("hijriAdj", 0));
        JSONArray prayedArr = call.getArray("prayedKeys");
        JSArray times = call.getArray("times");
        if (times != null) e.putString("times", times.toString());
        JSArray msgs = call.getArray("messages");
        if (msgs != null) e.putString("messages", msgs.toString());
        JSArray morning = call.getArray("morning");
        if (morning != null) e.putString("morning", morning.toString());
        e.apply();
        if (prayedArr != null) {
            try { for (int i = 0; i < prayedArr.length(); i++) AlarmScheduler.markPrayed(c, prayedArr.getString(i)); } catch (Exception ignored) {}
        }
        AlarmScheduler.scheduleAll(c);
        call.resolve(status(c));
    }

    @PluginMethod
    public void getStatus(PluginCall call) { call.resolve(status(getContext())); }

    @PluginMethod
    public void testNow(PluginCall call) {
        String[] plan = AlarmScheduler.showInterval(getContext());
        if (plan != null) AlarmScheduler.playPlan(getContext(), plan, null);
        call.resolve(status(getContext()));
    }

    /** Phone se chuni hui apni tone app ke andar mehfooz karo */
    @PluginMethod
    public void saveTone(PluginCall call) {
        String data = call.getString("data");
        if (data == null) { call.reject("no data"); return; }
        try {
            byte[] bytes = android.util.Base64.decode(data, android.util.Base64.DEFAULT);
            java.io.FileOutputStream fo = new java.io.FileOutputStream(AlarmScheduler.customTone(getContext()));
            fo.write(bytes); fo.close();
            AlarmScheduler.prefs(getContext()).edit().putString("tone", "custom").apply();
            AlarmScheduler.playPlan(getContext(), new String[]{AlarmScheduler.customTone(getContext()).getAbsolutePath(), null}, null);
            call.resolve(status(getContext()));
        } catch (Exception ex) { call.reject(ex.getMessage()); }
    }

    @PluginMethod
    public void testPrayer(PluginCall call) {
        String[] plan = AlarmScheduler.showPrayerTest(getContext());
        if (plan != null) AlarmScheduler.playPlan(getContext(), plan, null);
        call.resolve(status(getContext()));
    }

    @PluginMethod
    public void markPrayed(PluginCall call) {
        String key = call.getString("key");
        if (key != null) AlarmScheduler.markPrayed(getContext(), key);
        AlarmScheduler.schedulePrayer(getContext());
        call.resolve(status(getContext()));
    }

    @PluginMethod
    public void getLaunchTarget(PluginCall call) {
        JSObject r = new JSObject();
        android.app.Activity act = getActivity();
        String t = null;
        if (act != null && act.getIntent() != null) { t = act.getIntent().getStringExtra("open"); act.getIntent().removeExtra("open"); }
        r.put("open", t);
        call.resolve(r);
    }

    @PluginMethod
    public void openBattery(PluginCall call) {
        Context c = getContext();
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + c.getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ex) { openDetails(c); }
        call.resolve();
    }

    @PluginMethod
    public void openAutostart(PluginCall call) {
        Context c = getContext();
        String[][] targets = {
            {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
            {"com.letv.android.letvsafe", "com.letv.android.letvsafe.AutobootManageActivity"},
            {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
            {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
            {"com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"},
            {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"},
            {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
            {"com.transsion.phonemaster", "com.cyin.himgr.autostart.AutoStartActivity"}
        };
        boolean ok = false;
        for (String[] t : targets) {
            try {
                Intent i = new Intent();
                i.setComponent(new ComponentName(t[0], t[1]));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                ok = true;
                break;
            } catch (Exception ignored) {}
        }
        if (!ok) openDetails(c);
        JSObject r = new JSObject();
        r.put("opened", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) { openDetails(getContext()); call.resolve(); }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Context c = getContext();
        try {
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            i.putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ex) { openDetails(c); }
        call.resolve();
    }


    @PluginMethod
    public void openExactAlarm(PluginCall call) {
        Context c = getContext();
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                Intent i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + c.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            }
        } catch (Exception ex) { openDetails(c); }
        call.resolve();
    }

    @PluginMethod
    public void saveAzan(PluginCall call) {
        java.io.File f = new java.io.File(getContext().getFilesDir(), "custom_azan");
        String data = call.getString("data");
        try {
            if (data == null || data.isEmpty()) { f.delete(); call.resolve(); return; }
            byte[] b = android.util.Base64.decode(data, android.util.Base64.DEFAULT);
            java.io.FileOutputStream o = new java.io.FileOutputStream(f); o.write(b); o.close();
            call.resolve();
        } catch (Exception ex) { call.reject("save failed: " + ex.getMessage()); }
    }

    @PluginMethod
    public void testAzan(PluginCall call) {
        if (new java.io.File(getContext().getFilesDir(), "custom_azan").exists()) AzanService.start(getContext());
        call.resolve();
    }

    @PluginMethod
    public void stopAzan(PluginCall call) { AzanService.stop(getContext()); call.resolve(); }

    @PluginMethod
    public void getCrash(PluginCall call) {
        JSObject r = new JSObject();
        java.io.File f = new java.io.File(getContext().getFilesDir(), "crash.txt");
        String t = "";
        try { if (f.exists()) { byte[] b = new byte[(int) Math.min(f.length(), 20000)]; java.io.FileInputStream in = new java.io.FileInputStream(f); int n = in.read(b); in.close(); t = new String(b, 0, Math.max(0, n), "UTF-8"); } } catch (Exception ignored) {}
        if (Boolean.TRUE.equals(call.getBoolean("clear", false))) f.delete();
        r.put("log", t);
        call.resolve(r);
    }

    @PluginMethod
    public void syncNow(PluginCall call) { RemoteSync.run(getContext(), null); call.resolve(); }


    /** Tilawat waghaira offline ke liye file download (filesDir/audio/...) */
    @PluginMethod
    public void download(PluginCall call) {
        final String url = call.getString("url"), name = call.getString("name");
        if (url == null || name == null || name.contains("..")) { call.reject("bad args"); return; }
        final java.io.File f = new java.io.File(getContext().getFilesDir(), "audio/" + name);
        if (f.exists() && f.length() > 0) { JSObject r = new JSObject(); r.put("path", f.getAbsolutePath()); call.resolve(r); return; }
        new Thread(() -> {
            try {
                f.getParentFile().mkdirs();
                java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setInstanceFollowRedirects(true);
                if (h.getResponseCode() != 200) throw new Exception("HTTP " + h.getResponseCode());
                java.io.File tmp = new java.io.File(f.getAbsolutePath() + ".part");
                java.io.InputStream in = h.getInputStream(); java.io.FileOutputStream o = new java.io.FileOutputStream(tmp);
                byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n);
                o.close(); in.close();
                if (!tmp.renameTo(f)) throw new Exception("rename");
                JSObject r = new JSObject(); r.put("path", f.getAbsolutePath()); call.resolve(r);
            } catch (Exception ex) { call.reject("download failed: " + ex.getMessage()); }
        }).start();
    }

    @PluginMethod
    public void listFiles(PluginCall call) {
        String dir = call.getString("dir", "");
        java.io.File d = new java.io.File(getContext().getFilesDir(), "audio/" + dir);
        JSArray a = new JSArray();
        String[] names = d.list();
        if (names != null) for (String n : names) if (!n.endsWith(".part")) a.put(n);
        JSObject r = new JSObject(); r.put("files", a); r.put("base", d.getAbsolutePath()); call.resolve(r);
    }

    @PluginMethod
    public void deleteFiles(PluginCall call) {
        String dir = call.getString("dir", "");
        if (dir.contains("..")) { call.reject("bad"); return; }
        java.io.File d = new java.io.File(getContext().getFilesDir(), "audio/" + dir);
        java.io.File[] fs = d.listFiles();
        if (fs != null) for (java.io.File f : fs) f.delete();
        d.delete();
        call.resolve();
    }

    @PluginMethod
    public void openPrivateDns(PluginCall call) {
        Context c = getContext();
        String[] actions = {"android.settings.PRIVATE_DNS_SETTINGS", Settings.ACTION_WIRELESS_SETTINGS, Settings.ACTION_SETTINGS};
        for (String a : actions) {
            try { Intent i = new Intent(a); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(i); break; } catch (Exception ignored) {}
        }
        call.resolve();
    }

    /* ---------------- App ke andar se update ---------------- */
    @PluginMethod
    public void updateApp(PluginCall call) {
        Context c = getContext();
        String url = call.getString("url", "https://github.com/nu1346396-gif/BACHAO/releases/latest/download/Siraaj.apk");
        if (Build.VERSION.SDK_INT >= 26 && !c.getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + c.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            } catch (Exception ignored) {}
            JSObject o = new JSObject(); o.put("needPermission", true); call.resolve(o); return;
        }
        AppUpdater.download(c, url, (pc, state) -> {
            JSObject o = new JSObject(); o.put("percent", pc); o.put("state", state);
            notifyListeners("updateProgress", o);
        });
        JSObject o = new JSObject(); o.put("started", true); call.resolve(o);
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url", "")));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception ignored) {}
        call.resolve();
    }

    /* ---------------- Awaaz: phone ki TTS (Urdu/English/Arabic) — jab AI awaaz na mile ---------------- */
    private android.speech.tts.TextToSpeech tts;
    private boolean ttsReady = false;
    private final java.util.Map<String, PluginCall> ttsCalls = new java.util.HashMap<>();

    @PluginMethod
    public void speak(PluginCall call) {
        final String text = call.getString("text", "");
        final String lang = call.getString("lang", "ur");
        call.setKeepAlive(true);
        Runnable go = () -> {
            java.util.Locale loc = "en".equals(lang) ? java.util.Locale.US
                    : ("ar".equals(lang) ? new java.util.Locale("ar") : new java.util.Locale("ur", "PK"));
            int r = tts.setLanguage(loc);
            if ((r == android.speech.tts.TextToSpeech.LANG_MISSING_DATA || r == android.speech.tts.TextToSpeech.LANG_NOT_SUPPORTED) && "ur".equals(lang))
                r = tts.setLanguage(new java.util.Locale("hi", "IN"));
            if (r == android.speech.tts.TextToSpeech.LANG_MISSING_DATA || r == android.speech.tts.TextToSpeech.LANG_NOT_SUPPORTED) {
                JSObject o = new JSObject(); o.put("ok", false); o.put("reason", "lang"); call.resolve(o); call.setKeepAlive(false); return;
            }
            tts.setSpeechRate("ar".equals(lang) ? 0.85f : 0.95f);
            String id = "s" + System.nanoTime();
            synchronized (ttsCalls) { ttsCalls.put(id, call); }
            tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, id);
        };
        if (tts != null && ttsReady) { go.run(); return; }
        tts = new android.speech.tts.TextToSpeech(getContext(), st -> {
            ttsReady = st == android.speech.tts.TextToSpeech.SUCCESS;
            if (!ttsReady) { JSObject o = new JSObject(); o.put("ok", false); call.resolve(o); call.setKeepAlive(false); return; }
            tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
                public void onStart(String id) {}
                public void onDone(String id) { finish(id, true); }
                public void onError(String id) { finish(id, false); }
                public void onStop(String id, boolean interrupted) { finish(id, false); }
            });
            go.run();
        });
    }

    private void finish(String id, boolean ok) {
        PluginCall c;
        synchronized (ttsCalls) { c = ttsCalls.remove(id); }
        if (c != null) { JSObject o = new JSObject(); o.put("ok", ok); c.resolve(o); c.setKeepAlive(false); }
    }

    @PluginMethod
    public void stopSpeak(PluginCall call) {
        try { if (tts != null) tts.stop(); } catch (Exception ignored) {}
        java.util.List<String> ids;
        synchronized (ttsCalls) { ids = new java.util.ArrayList<>(ttsCalls.keySet()); }
        for (String id : ids) finish(id, false);
        call.resolve();
    }

    /* ---------------- Bachao Shield (poore phone ka blocker) ---------------- */
    @PluginMethod
    public void shieldStatus(PluginCall call) { call.resolve(shieldObj(getContext())); }

    @PluginMethod
    public void shieldConfig(PluginCall call) {
        Context c = getContext();
        android.content.SharedPreferences.Editor e = ShieldService.prefs(c).edit();
        if (call.hasOption("on")) e.putBoolean("on", call.getBoolean("on", true));
        JSONArray custom = call.getArray("custom");
        if (custom != null) e.putString("custom", custom.toString());
        JSONArray iw = call.getArray("ignoreWords");
        if (iw != null) e.putString("ignoreWords", iw.toString());
        JSONArray content = call.getArray("content");
        if (content != null) e.putString("content", content.toString());
        JSONArray aw = call.getArray("adminWords");
        if (aw != null) e.putString("adminWords", aw.toString());
        JSONArray ip = call.getArray("ignorePkgs");
        if (ip != null) e.putString("ignorePkgs", ip.toString());
        e.putLong("changed", System.currentTimeMillis());
        e.commit();
        try { Intent b = new Intent(ShieldService.ACTION_RELOAD); b.setPackage(c.getPackageName()); c.sendBroadcast(b); } catch (Exception ignored) {}
        call.resolve(shieldObj(c));
    }

    @PluginMethod
    public void openShieldSettings(PluginCall call) {
        Context c = getContext();
        try {
            Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ex) { openDetails(c); }
        call.resolve();
    }

    @PluginMethod
    public void testShield(PluginCall call) {
        if (ShieldService.isEnabledInSystem(getContext())) {
            Intent b = new Intent(ShieldService.ACTION_TEST); b.setPackage(getContext().getPackageName());
            getContext().sendBroadcast(b); call.resolve(); return;
        }
        Intent i = new Intent(getContext(), ShieldActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    /** Phone ki apps ki list (Shield se azaad karne ke liye) */
    @PluginMethod
    public void listApps(PluginCall call) {
        new Thread(() -> {
            try {
                android.content.pm.PackageManager pm = getContext().getPackageManager();
                Intent i = new Intent(Intent.ACTION_MAIN); i.addCategory(Intent.CATEGORY_LAUNCHER);
                java.util.List<android.content.pm.ResolveInfo> l = pm.queryIntentActivities(i, 0);
                java.util.TreeMap<String, String> m = new java.util.TreeMap<>(String.CASE_INSENSITIVE_ORDER);
                for (android.content.pm.ResolveInfo r : l) {
                    String pkg = r.activityInfo.packageName;
                    if (pkg.equals(getContext().getPackageName())) continue;
                    m.put(String.valueOf(r.loadLabel(pm)) + "\t" + pkg, pkg);
                }
                JSONArray arr = new JSONArray();
                for (java.util.Map.Entry<String, String> e : m.entrySet()) {
                    JSObject o = new JSObject();
                    o.put("label", e.getKey().split("\t")[0]);
                    o.put("pkg", e.getValue());
                    arr.put(o);
                }
                JSObject res = new JSObject(); res.put("apps", arr); call.resolve(res);
            } catch (Exception ex) { call.reject(ex.getMessage()); }
        }).start();
    }

    private JSObject shieldObj(Context c) {
        android.content.SharedPreferences sp = ShieldService.prefs(c);
        JSObject o = new JSObject();
        o.put("enabled", ShieldService.isEnabledInSystem(c));
        o.put("on", sp.getBoolean("on", true));
        boolean sameDay = ShieldService.dayKey().equals(sp.getString("day", ""));
        o.put("today", sameDay ? sp.getInt("today", 0) : 0);
        o.put("total", sp.getInt("total", 0));
        o.put("lastAt", sp.getLong("lastAt", 0));
        o.put("custom", sp.getString("custom", "[]"));
        o.put("ignoreWords", sp.getString("ignoreWords", "[]"));
        o.put("ignorePkgs", sp.getString("ignorePkgs", "[]"));
        o.put("wasOn", sp.getBoolean("wasOn", false));
        String lp = sp.getString("lastPkg", "");
        o.put("lastPkg", lp);
        o.put("lastHit", sp.getString("lastHit", ""));
        String label = lp;
        try { label = c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(lp, 0)).toString(); } catch (Exception ignored) {}
        o.put("lastApp", label);
        return o;
    }

    private void openDetails(Context c) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ignored) {}
    }

    private JSObject status(Context c) {
        JSObject r = new JSObject();
        android.content.SharedPreferences p = AlarmScheduler.prefs(c);
        r.put("interval", p.getInt("interval", 0));
        r.put("nextInterval", p.getLong("nextInterval", 0));
        r.put("nextDaily", p.getLong("nextDaily", 0));
        r.put("nextDurood", p.getLong("nextDurood", 0));
        r.put("nextPrayer", p.getLong("nextPrayer", 0));
        r.put("prayed", p.getString("prayed", "{}"));
        r.put("notificationsEnabled", AlarmScheduler.canNotify(c));
        boolean exact = true;
        if (Build.VERSION.SDK_INT >= 31) {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            exact = am != null && am.canScheduleExactAlarms();
        }
        r.put("exactAlarms", exact);
        boolean battery = true;
        if (Build.VERSION.SDK_INT >= 23) {
            PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
            battery = pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName());
        }
        r.put("batteryUnrestricted", battery);
        r.put("manufacturer", Build.MANUFACTURER);
        r.put("nextRamadan", p.getLong("nextRamadan", 0));
        r.put("azanFile", new java.io.File(c.getFilesDir(), "custom_azan").exists());
        r.put("sdk", Build.VERSION.SDK_INT);
        return r;
    }
}
