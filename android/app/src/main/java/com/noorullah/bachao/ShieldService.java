package com.noorullah.bachao;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import org.json.JSONArray;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Bachao Shield — poore phone ki har app aur browser mein screen par likha hua
 * parhta hai. Fahash website ya alfaaz nazar aayen to foran wapas jata hai aur
 * Allah ke naam + Quran/Hadees wali screen dikhata hai.
 * Kuch bhi phone se bahar nahin jata — sab phone ke andar hi hota hai.
 */
public class ShieldService extends AccessibilityService {

    public static final String PREFS = "bachao_shield";

    /** Website ke naam — URL / text mein kahin bhi hon to block */
    private static final String[] DOMAINS = {
        "pornhub", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "spankbang", "brazzers",
        "onlyfans", "chaturbate", "stripchat", "bongacams", "livejasmin", "cam4", "myfreecams",
        "eporner", "tnaflix", "porntrex", "hqporner", "txxx", "beeg", "motherless", "rule34",
        "nhentai", "hentaihaven", "hanime", "fapello", "thothub", "erome", "imagefap", "literotica",
        "porn.com", "sex.com", "xxx.com", "fansly", "manyvids", "clips4sale", "pornhat", "porndig",
        "4tube", "tube8", "sunporno", "drtuber", "nuvid", "fuq.com", "ixxx", "pornone", "desitales",
        "antarvasna", "kamababa", "freesexkahani", "indiansex", "desixnxx", "mmsbee", "aagmaal",
        "uncutmaza", "ullu.app", "primeshots", "kooku", "hotshots", "xmaza", "fsiblog", "masahub",
        "noodlemagazine", "sxyprn", "pornzog", "yourporn", "efukt", "fapster", "porntube", "perfectgirls"
    };

    /** Alfaaz — sirf poore lafz par match (taake "Sussex" jaisi cheezein block na hon) */
    private static final String[] WORDS = {
        "porn", "porno", "pornography", "xxx", "nsfw", "hentai", "nude", "nudes", "nudity",
        "sex video", "sex videos", "sexy video", "sexy videos", "hot video", "bf video", "blue film",
        "adult video", "adult videos", "18+ video", "onlyfans leak", "leaked nudes", "mms video",
        "chudai", "chodna", "nangi", "nanga", "gandi video", "gandi film", "sexy photo", "xvideo",
        "milf", "boobs", "pussy", "dick pic", "blowjob", "camgirl", "strip tease", "erotic",
        "bhabhi sexy", "desi sexy", "sexting", "nude call", "video call sexy",
        "سیکس", "ننگی", "فحش", "سیکسی", "سکس", "पोर्न", "सेक्स", "नंगी", "चुदाई", "सेक्सी"
    };

    /** Yeh apps kabhi scan nahin hoti (apni app, keyboard, system) */
    private static final String[] SKIP_PKG = {
        "com.siraaj.app", "com.android.systemui", "com.google.android.inputmethod",
        "com.touchtype.swiftkey", "com.miui.securitycenter", "com.android.settings",
        "com.google.android.packageinstaller", "com.android.packageinstaller", "com.miui.home",
        "com.android.launcher3", "com.google.android.apps.nexuslauncher"
    };

    private static Pattern wordPattern;
    private static List<String> extraDomains = new ArrayList<>();
    private static long patternBuiltAt = 0;

    private final Handler h = new Handler(Looper.getMainLooper());
    private long lastScan = 0, lastBlock = 0;
    private boolean pending = false;
    private String lastPkg = "";

    public static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, MODE_PRIVATE); }

    public static boolean isOn(Context c) { return prefs(c).getBoolean("on", true); }

    public static boolean isEnabledInSystem(Context c) {
        try {
            String s = android.provider.Settings.Secure.getString(c.getContentResolver(),
                    android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            return s != null && s.toLowerCase(Locale.ROOT).contains((c.getPackageName() + "/").toLowerCase(Locale.ROOT))
                    && s.toLowerCase(Locale.ROOT).contains("shieldservice");
        } catch (Exception e) { return false; }
    }

    /** Apne alfaaz (JS se) shamil kar ke pattern banao */
    private static synchronized void build(Context c) {
        long changed = prefs(c).getLong("changed", 0);
        if (wordPattern != null && changed <= patternBuiltAt) return;
        List<String> words = new ArrayList<>();
        for (String w : WORDS) words.add(w);
        extraDomains = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs(c).getString("custom", "[]"));
            for (int i = 0; i < a.length(); i++) {
                String w = a.getString(i).trim().toLowerCase(Locale.ROOT);
                if (w.length() < 3) continue;
                if (w.contains(".")) extraDomains.add(w); else words.add(w);
            }
        } catch (Exception ignored) {}
        StringBuilder sb = new StringBuilder("(?<![\\p{L}\\p{N}])(?:");
        for (int i = 0; i < words.size(); i++) {
            if (i > 0) sb.append('|');
            sb.append(Pattern.quote(words.get(i)).replace(" ", "\\E[\\s_\\-.]*\\Q"));
        }
        sb.append(")(?![\\p{L}\\p{N}])");
        wordPattern = Pattern.compile(sb.toString(), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
        patternBuiltAt = System.currentTimeMillis();
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        build(this);
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null || !isOn(this)) return;
        CharSequence p = e.getPackageName();
        String pkg = p == null ? "" : p.toString();
        if (pkg.isEmpty() || skip(pkg)) return;
        lastPkg = pkg;

        // Search box mein likha (typing) — foran check
        if (e.getEventType() == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED) {
            StringBuilder t = new StringBuilder();
            for (CharSequence cs : e.getText()) if (cs != null) t.append(cs).append(' ');
            String hit = match(t.toString());
            if (hit != null) { block(pkg, hit); return; }
        }
        // Screen badli — thora ruk kar poori screen parho (battery bachao)
        long now = SystemClock.uptimeMillis();
        if (pending) return;
        long wait = Math.max(0, 450 - (now - lastScan));
        pending = true;
        h.postDelayed(this::scanNow, wait);
    }

    private boolean skip(String pkg) {
        for (String s : SKIP_PKG) if (pkg.equals(s)) return true;
        return pkg.contains("inputmethod") || pkg.contains("keyboard");
    }

    private void scanNow() {
        pending = false;
        lastScan = SystemClock.uptimeMillis();
        if (SystemClock.uptimeMillis() - lastBlock < 1500) return;
        AccessibilityNodeInfo root;
        try { root = getRootInActiveWindow(); } catch (Exception ex) { return; }
        if (root == null) return;
        CharSequence rp = root.getPackageName();
        String pkg = rp == null ? lastPkg : rp.toString();
        if (skip(pkg)) return;
        StringBuilder sb = new StringBuilder(4096);
        int[] count = {0};
        collect(root, sb, count, 0);
        String hit = match(sb.toString());
        if (hit != null) block(pkg, hit);
    }

    private void collect(AccessibilityNodeInfo n, StringBuilder sb, int[] count, int depth) {
        if (n == null || count[0] > 1800 || depth > 40 || sb.length() > 60000) return;
        count[0]++;
        try {
            CharSequence t = n.getText();
            if (t != null && t.length() > 0) sb.append(t).append(" \n ");
            CharSequence d = n.getContentDescription();
            if (d != null && d.length() > 0) sb.append(d).append(" \n ");
            for (int i = 0; i < n.getChildCount(); i++) {
                AccessibilityNodeInfo ch = n.getChild(i);
                if (ch != null) collect(ch, sb, count, depth + 1);
            }
        } catch (Exception ignored) {}
    }

    /** Text mein koi gandi cheez? — mili to wohi lafz wapas */
    String match(String text) {
        if (text == null || text.length() < 3) return null;
        build(this);
        String low = text.toLowerCase(Locale.ROOT);
        for (String d : DOMAINS) if (low.contains(d)) return d;
        for (String d : extraDomains) if (low.contains(d)) return d;
        java.util.regex.Matcher m = wordPattern.matcher(text);
        if (m.find()) return m.group();
        return null;
    }

    private void block(String pkg, String hit) {
        long now = SystemClock.uptimeMillis();
        if (now - lastBlock < 1500) return;
        lastBlock = now;
        // 1) wapas — gandi screen se hatao
        try { performGlobalAction(GLOBAL_ACTION_BACK); } catch (Exception ignored) {}
        h.postDelayed(() -> { try { performGlobalAction(GLOBAL_ACTION_BACK); } catch (Exception ignored) {} }, 180);
        // 2) ginti
        SharedPreferences sp = prefs(this);
        String day = dayKey();
        int today = day.equals(sp.getString("day", "")) ? sp.getInt("today", 0) : 0;
        sp.edit().putString("day", day).putInt("today", today + 1)
                .putInt("total", sp.getInt("total", 0) + 1)
                .putLong("lastAt", System.currentTimeMillis()).apply();
        // 3) Allah ke naam wali screen
        h.postDelayed(() -> {
            try {
                Intent i = new Intent(this, ShieldActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NO_ANIMATION);
                i.putExtra("pkg", pkg);
                startActivity(i);
            } catch (Exception ignored) {
                try { performGlobalAction(GLOBAL_ACTION_HOME); } catch (Exception ig) {}
            }
        }, 260);
    }

    static String dayKey() {
        Calendar c = Calendar.getInstance();
        return c.get(Calendar.YEAR) + "-" + (c.get(Calendar.MONTH) + 1) + "-" + c.get(Calendar.DAY_OF_MONTH);
    }

    @Override
    public void onInterrupt() {}
}
