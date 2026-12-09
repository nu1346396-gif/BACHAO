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
        return r;
    }
}
