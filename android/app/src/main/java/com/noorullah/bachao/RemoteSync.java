package com.noorullah.bachao;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** App band ho tab bhi admin ki tabdeeliyan (notifications + "abhi bhejein" paigham) le aata hai */
class RemoteSync {
    static final String[] URLS = {
            "https://raw.githubusercontent.com/nu1346396-gif/BACHAO/main/remote/config.json",
            "https://cdn.jsdelivr.net/gh/nu1346396-gif/BACHAO@main/remote/config.json"
    };
    static final long EVERY = 45 * 60000L;

    static boolean due(Context c) {
        return System.currentTimeMillis() - AlarmScheduler.prefs(c).getLong("lastSync", 0) > EVERY;
    }

    static void run(Context c, BroadcastReceiver.PendingResult pr) {
        final Context app = c.getApplicationContext();
        AlarmScheduler.prefs(app).edit().putLong("lastSync", System.currentTimeMillis()).apply();
        new Thread(() -> {
            try { sync(app); } catch (Throwable t) { Log.i(AlarmScheduler.TAG, "sync " + t); }
            if (pr != null) try { pr.finish(); } catch (Exception ignored) {}
        }).start();
    }

    static JSONObject tri(JSONObject o, String L) {
        if (o == null) return null;
        JSONObject x = o.optJSONObject(L);
        if (x == null) x = o.optJSONObject("ro");
        if (x == null) x = o.optJSONObject("en");
        return x;
    }

    static void sync(Context c) throws Exception {
        String body = null;
        for (String u : URLS) {
            try {
                HttpURLConnection h = (HttpURLConnection) new URL(u + "?t=" + (System.currentTimeMillis() / 600000L)).openConnection();
                h.setConnectTimeout(7000); h.setReadTimeout(7000);
                if (h.getResponseCode() != 200) continue;
                BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), "UTF-8"));
                StringBuilder sb = new StringBuilder(); String line;
                while ((line = r.readLine()) != null) sb.append(line).append('\n');
                r.close(); body = sb.toString(); break;
            } catch (Exception ignored) {}
        }
        if (body == null) return;
        JSONObject cfg = new JSONObject(body);
        SharedPreferences p = AlarmScheduler.prefs(c);
        String L = AlarmScheduler.lang(c);
        JSONArray n = cfg.optJSONArray("notifications");
        if (n != null) {
            JSONArray out = new JSONArray();
            for (int i = 0; i < n.length(); i++) {
                JSONObject x = tri(n.optJSONObject(i), L);
                if (x == null) continue;
                String t = x.optString("title", ""), tx = x.optString("text", "");
                if (t.isEmpty() && tx.isEmpty()) continue;
                JSONObject o = new JSONObject(); o.put("title", t); o.put("text", tx); out.put(o);
            }
            p.edit().putString("remote", out.toString()).apply();
        }
        // Admin: Shield ke alfaaz + Gunah/Azaab mazmoon (block screen ke liye)
        try {
            SharedPreferences sh = ShieldService.prefs(c);
            SharedPreferences.Editor se = sh.edit();
            JSONObject shield = cfg.optJSONObject("shield");
            if (shield != null && shield.optJSONArray("words") != null) se.putString("adminWords", shield.optJSONArray("words").toString());
            JSONObject az = cfg.optJSONObject("azaab");
            JSONArray g = az == null ? null : az.optJSONArray("gunah");
            if (g != null && g.length() > 0) {
                JSONArray out = new JSONArray();
                for (int i = 0; i < g.length(); i++) {
                    JSONObject x = g.optJSONObject(i); if (x == null || x.optBoolean("off", false)) continue;
                    JSONObject o = new JSONObject();
                    o.put("e", x.optString("e", "")); o.put("t", x.optString("t", ""));
                    o.put("az", x.optString("azaab", "")); o.put("ref", x.optString("azRef", x.optString("ref", "")));
                    JSONArray b = x.optJSONArray("bachao"); if (b != null) o.put("bachao", b);
                    out.put(o);
                }
                se.putString("content", out.toString());
            }
            se.putLong("changed", System.currentTimeMillis()).commit();
            try { android.content.Intent b = new android.content.Intent(ShieldService.ACTION_RELOAD); b.setPackage(c.getPackageName()); c.sendBroadcast(b); } catch (Exception ignored) {}
        } catch (Exception ignored) {}
        JSONObject push = cfg.optJSONObject("push");
        if (push != null && push.optBoolean("active", false)) {
            String id = push.optString("id", "");
            long until = push.optLong("until", 0);
            if (!id.isEmpty() && !id.equals(p.getString("lastPush", "")) && (until == 0 || until > System.currentTimeMillis())) {
                JSONObject x = tri(push, L);
                if (x != null) AlarmScheduler.showPush(c, x.optString("title", "Siraaj"), x.optString("text", ""));
                p.edit().putString("lastPush", id).apply();
            }
        }
    }
}
