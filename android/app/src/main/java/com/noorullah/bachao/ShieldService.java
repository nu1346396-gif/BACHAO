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
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bachao Shield v2 — samajhdar blocker.
 * Ghalat block se bachne ke liye 3 darje:
 *  1) Pakki fahash websites (pornhub, xvideos…) — kahin bhi nazar aayen → block
 *  2) Address bar / search box mein likha hua (jo aap khud dhoondte hain) → saare alfaaz check
 *  3) Screen ka baaqi text → sirf wazeh fahash jumle; aam alfaaz ("sexy", "hot") nahin.
 *     Chat apps (WhatsApp waghera) ka baaqi text check nahin hota.
 *     "addiction / tauba / bachna" jaisa mazmoon ho to alfaaz par block nahin (sirf websites par).
 * Sab phone ke andar — koi data bahar nahin jata.
 */
public class ShieldService extends AccessibilityService {

    public static final String PREFS = "bachao_shield";

    /** Pakki fahash websites — poore lafz ki soorat mein kahin bhi mile to block */
    private static final String[] DOMAINS = {
        "pornhub", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "spankbang", "brazzers",
        "onlyfans", "chaturbate", "stripchat", "bongacams", "livejasmin", "myfreecams",
        "eporner", "tnaflix", "porntrex", "hqporner", "nhentai", "hentaihaven", "fapello", "thothub",
        "literotica", "fansly", "manyvids", "clips4sale", "antarvasna", "kamababa", "freesexkahani",
        "desixnxx", "mmsbee", "uncutmaza", "noodlemagazine", "sxyprn", "perfectgirls", "pornhat",
        "porndig", "sunporno", "drtuber", "pornone", "pornzog", "porntube", "yourporn", "efukt"
    };

    /** Yeh naam aam alfaaz se milte hain — is liye sirf address bar / search box mein check */
    private static final String[] URL_ONLY = {
        "beeg.com", "cam4.com", "hanime.tv", "erome.com", "txxx.com", "tube8.com", "4tube.com",
        "nuvid.com", "motherless.com", "rule34", "imagefap", "aagmaal", "masahub", "fsiblog",
        "xmaza", "ullu.app", "porn.com", "sex.com", "xxx.com", "fuq.com", "ixxx.com", "kooku",
        "primeshots", "hotshots.app", "desitales", "indiansex", "fapster"
    };

    /** Wazeh fahash jumle — screen par kahin bhi (chat apps ke ilawa) */
    private static final String[] STRONG = {
        "porn", "porno", "pornography", "hentai", "nudes", "xvideo",
        "sex video", "sex videos", "sexy video", "sexy videos", "bf video", "blue film",
        "adult video", "adult videos", "18+ video", "leaked nudes", "onlyfans leak", "mms video",
        "chudai", "chodna", "gandi video", "gandi film", "nangi video", "blowjob", "pussy",
        "dick pic", "nude call", "sexy photo", "desi sexy", "bhabhi sexy",
        "سیکس ویڈیو", "سیکسی ویڈیو", "ننگی ویڈیو", "فحش ویڈیو", "पोर्न", "सेक्स वीडियो",
        "सेक्सी वीडियो", "चुदाई", "नंगी वीडियो"
    };

    /** Aam alfaaz — sirf jab aap khud search / address bar mein likhein */
    private static final String[] WEAK = {
        "sex", "sexy", "xxx", "nude", "nudity", "nsfw", "milf", "boobs", "camgirl", "strip tease",
        "erotic", "hot video", "hot videos", "nangi", "nanga", "horny", "sexting",
        "سیکس", "سیکسی", "ننگی", "सेक्स", "सेक्सी", "नंगी"
    };

    /** Bachne / islah ka mazmoon — aisi screen par alfaaz ki wajah se block nahin */
    private static final String[] SAFE_CONTEXT = {
        "addiction", "addicted", "quit", "quitting", "recovery", "relapse", "nofap", "awareness",
        "chhodna", "chorna", "chhorna", "bachna", "bachne", "bachein", "bachao", "tauba", "toba",
        "gunah", "haram", "siraaj", "ilaj", "nuqsan", "نقصان", "توبہ", "گناہ", "حرام", "بچنے"
    };

    private static final String[] BROWSERS = {
        "com.android.chrome", "org.mozilla.firefox", "com.opera.browser", "com.opera.mini.native",
        "com.brave.browser", "com.microsoft.emmx", "com.mi.globalbrowser", "com.android.browser",
        "com.UCMobile.intl", "com.uc.browser.en", "com.sec.android.app.sbrowser",
        "com.duckduckgo.mobile.android", "com.kiwibrowser.browser", "com.vivaldi.browser",
        "com.google.android.googlequicksearchbox", "com.chrome.beta", "org.mozilla.focus"
    };

    /** Social apps — yahan aam alfaaz par bhi nazar (2 alag gande alfaaz = block) */
    private static final String[] SOCIAL = {
        "com.facebook.katana", "com.facebook.lite", "com.instagram.android", "com.instagram.lite",
        "com.zhiliaoapp.musically", "com.ss.android.ugc.trill", "com.zhiliaoapp.musically.go", "com.google.android.youtube",
        "com.twitter.android", "com.reddit.frontpage", "com.pinterest", "in.mohalla.video", "com.eterno.shortvideos",
        "video.like", "com.kwai.video", "com.snapchat.android", "app.revanced.android.youtube", "com.vanced.android.youtube",
        "com.bigo.live", "sg.bigo.live", "com.tango.me", "com.mobile.legends", "com.threads.android", "com.instagram.barcelona"
    };

    /** Chat apps — doston ke messages par block nahin (sirf pakki websites ke links par) */
    private static final String[] CHAT = {
        "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "com.google.android.apps.messaging",
        "com.facebook.orca", "com.google.android.gm", "com.android.mms", "com.imo.android.imoim",
        "com.viber.voip", "com.discord"
    };

    /** Yeh apps kabhi scan nahin hoti (apni app, keyboard, system, launcher) */
    private static final String[] SKIP_PKG = {
        "com.siraaj.app", "com.android.systemui", "com.miui.securitycenter", "com.android.settings",
        "com.google.android.packageinstaller", "com.android.packageinstaller", "com.miui.home",
        "com.mi.android.globallauncher", "com.android.launcher3", "com.google.android.apps.nexuslauncher",
        "com.miui.notification", "com.android.phone", "com.google.android.dialer", "com.android.incallui",
        "com.android.vending", "com.google.android.permissioncontroller", "com.miui.packageinstaller"
    };

    private static Pattern pStrong, pWeak, pSafe, pDomain, pUrlOnly;
    /** Hazaron alfaaz bhi tez chalein: akele alfaaz HashSet mein, jumle alag */
    private static Set<String> cSingles = new HashSet<>();
    private static List<String> cPhrases = new ArrayList<>();
    private static final Pattern NON_WORD = Pattern.compile("[^\\p{L}\\p{M}\\p{N}+]+");

    private static String norm(CharSequence t) {
        return " " + NON_WORD.matcher(t.toString().toLowerCase(Locale.ROOT)).replaceAll(" ").trim() + " ";
    }

    private static String findCustom(CharSequence text) {
        if (text == null || text.length() < 2 || (cSingles.isEmpty() && cPhrases.isEmpty())) return null;
        String n = norm(text);
        if (!cSingles.isEmpty()) {
            int i = 1, len = n.length();
            while (i < len) {
                int j = n.indexOf(' ', i);
                if (j < 0) j = len;
                if (j > i && cSingles.contains(n.substring(i, j))) return n.substring(i, j);
                i = j + 1;
            }
        }
        for (String ph : cPhrases) if (n.contains(ph)) return ph.trim();
        return null;
    }
    private static Set<String> ignorePkgs = new HashSet<>();
    private static long builtAt = 0;

    private final Handler h = new Handler(Looper.getMainLooper());
    private volatile long lastScan = 0, lastBlock = 0;
    private volatile boolean pending = false;
    private String lastPkg = "";

    /** Shield alag process (":shield") mein chalta hai — app band ho tab bhi. MULTI_PROCESS se dono taraf ki settings taaza rehti hain. */
    @SuppressWarnings("deprecation")
    public static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, MODE_PRIVATE | MODE_MULTI_PROCESS); }

    public static boolean isOn(Context c) { return prefs(c).getBoolean("on", true); }

    public static boolean isEnabledInSystem(Context c) {
        try {
            String s = android.provider.Settings.Secure.getString(c.getContentResolver(),
                    android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (s == null) return false;
            s = s.toLowerCase(Locale.ROOT);
            return s.contains((c.getPackageName() + "/").toLowerCase(Locale.ROOT)) && s.contains("shieldservice");
        } catch (Exception e) { return false; }
    }

    private static List<String> jsonList(SharedPreferences sp, String key) {
        List<String> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(sp.getString(key, "[]"));
            for (int i = 0; i < a.length(); i++) {
                String w = a.getString(i).trim().toLowerCase(Locale.ROOT);
                if (!w.isEmpty()) out.add(w);
            }
        } catch (Exception ignored) {}
        return out;
    }

    private static Pattern words(List<String> list) {
        if (list.isEmpty()) return null;
        StringBuilder sb = new StringBuilder("(?<![\\p{L}\\p{N}])(?:");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append('|');
            sb.append(Pattern.quote(list.get(i)).replace(" ", "\\E[\\s_\\-.]*\\Q"));
        }
        sb.append(")(?![\\p{L}\\p{N}])");
        return Pattern.compile(sb.toString(), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    }

    private static List<String> minus(String[] base, Set<String> ignore) {
        List<String> out = new ArrayList<>();
        for (String w : base) if (!ignore.contains(w.toLowerCase(Locale.ROOT))) out.add(w);
        return out;
    }

    /** Patterns banao (apne alfaaz + "ignore" list ke saath) */
    private static synchronized void build(Context c) {
        SharedPreferences sp = prefs(c);
        long changed = sp.getLong("changed", 0);
        if (pStrong != null && changed <= builtAt) return;
        Set<String> ignore = new HashSet<>(jsonList(sp, "ignoreWords"));
        ignorePkgs = new HashSet<>(jsonList(sp, "ignorePkgs"));
        List<String> strong = minus(STRONG, ignore), weak = minus(WEAK, ignore);
        List<String> doms = minus(DOMAINS, ignore), urlOnly = minus(URL_ONLY, ignore);
        List<String> mine = jsonList(sp, "custom");
        mine.addAll(jsonList(sp, "adminWords"));   // admin ke alfaaz (sab users ke liye)
        List<String> custom = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String w : mine) {
            if (w.length() < 2 || ignore.contains(w) || !seen.add(w)) continue;
            if (w.contains(".") && !w.contains(" ")) doms.add(w); else custom.add(w);
        }
        // aap ke / admin ke alfaaz — har jagah, har app mein
        Set<String> singles = new HashSet<>(); List<String> phrases = new ArrayList<>();
        for (String w : custom) {
            String nw = norm(w);
            if (nw.trim().isEmpty()) continue;
            if (nw.trim().contains(" ")) phrases.add(nw); else singles.add(nw.trim());
        }
        cSingles = singles; cPhrases = phrases;
        pStrong = words(strong);
        pWeak = words(weak);
        pDomain = words(doms);
        pUrlOnly = words(urlOnly);
        List<String> safe = new ArrayList<>();
        for (String s : SAFE_CONTEXT) safe.add(s);
        pSafe = words(safe);
        builtAt = System.currentTimeMillis();
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((th, ex) -> {
            try { prefs(ShieldService.this).edit().putString("lastCrash", System.currentTimeMillis() + " " + android.util.Log.getStackTraceString(ex).substring(0, Math.min(600, android.util.Log.getStackTraceString(ex).length()))).commit(); } catch (Throwable ignored) {}
            if (prev != null) prev.uncaughtException(th, ex);
        });
        build(this);
        try { prefs(this).edit().putBoolean("wasOn", true).apply(); } catch (Throwable ignored) {}
        keepAlive();
        try {
            android.content.IntentFilter f = new android.content.IntentFilter(ACTION_TEST);
            f.addAction(ACTION_RELOAD);
            if (android.os.Build.VERSION.SDK_INT >= 33) registerReceiver(rx, f, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(rx, f);
        } catch (Exception ignored) {}
    }

    static final String ACTION_TEST = "com.siraaj.app.SHIELD_TEST", ACTION_RELOAD = "com.siraaj.app.SHIELD_RELOAD";
    private final android.content.BroadcastReceiver rx = new android.content.BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            if (ACTION_TEST.equals(i.getAction())) h.post(() -> showOverlay("test"));
            else { builtAt = 0; build(ShieldService.this); keepAlive(); }
        }
    };

    /** Hamesha chalu: chhoti si notification "Shield ON" — is se phone Shield ko band nahin karta */
    private void keepAlive() {
        try {
            android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                android.app.NotificationChannel ch = new android.app.NotificationChannel("shield", "Bachao Shield", android.app.NotificationManager.IMPORTANCE_MIN);
                ch.setShowBadge(false);
                nm.createNotificationChannel(ch);
            }
            Intent open = new Intent(this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            android.app.PendingIntent pi = android.app.PendingIntent.getActivity(this, 4401, open,
                    android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
            int today = prefs(this).getInt("today", 0);
            android.app.Notification.Builder b = android.os.Build.VERSION.SDK_INT >= 26
                    ? new android.app.Notification.Builder(this, "shield") : new android.app.Notification.Builder(this);
            b.setSmallIcon(getApplicationInfo().icon)
             .setContentTitle("🛡️ Bachao Shield ON")
             .setContentText(dayKey().equals(prefs(this).getString("day", "")) && today > 0
                     ? "Aaj Allah ne " + today + " dafa bachaya 🤲" : "Aap ka phone mehfooz hai — Allah dekh raha hai")
             .setOngoing(true).setContentIntent(pi);
            android.app.Notification n = b.build();
            if (android.os.Build.VERSION.SDK_INT >= 34)
                startForeground(4401, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            else if (android.os.Build.VERSION.SDK_INT >= 29)
                startForeground(4401, n, 0);
            else startForeground(4401, n);
        } catch (Throwable t) { /* notification na bhi bane to Shield chalta rahe */ }
    }

    /* ---- Tez aur mazboot: screen parhna alag thread par (main thread kabhi na atke → Android Shield band na kare) ---- */
    private android.os.HandlerThread bgThread;
    private Handler bg;
    private volatile boolean onCached = true;
    private volatile long prefCheckedAt = 0;

    private Handler bg() {
        if (bg == null) {
            bgThread = new android.os.HandlerThread("shield-scan");
            bgThread.start();
            bg = new Handler(bgThread.getLooper());
        }
        return bg;
    }

    private void refreshPrefs() {
        long now = SystemClock.uptimeMillis();
        if (now - prefCheckedAt < 2000) return;
        prefCheckedAt = now;
        try { onCached = isOn(this); build(this); } catch (Throwable ignored) {}
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        try {
            if (e == null || overlay != null) return;
            refreshPrefs();
            if (!onCached) return;
            CharSequence p = e.getPackageName();
            final String pkg = p == null ? "" : p.toString();
            if (pkg.isEmpty() || skip(pkg)) return;
            lastPkg = pkg;

            // Search / address bar mein typing — foran check (worker par)
            if (e.getEventType() == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED) {
                final StringBuilder t = new StringBuilder();
                for (CharSequence cs : e.getText()) if (cs != null) t.append(cs).append(' ');
                if (t.length() > 1) bg().post(() -> {
                    try {
                        String hit = findCustom(t);
                        if (hit == null) hit = in(pkg, CHAT) ? find(pDomain, t) : matchField(t.toString());
                        if (hit != null) block(pkg, hit);
                    } catch (Throwable ignored) {}
                });
            }
            long now = SystemClock.uptimeMillis();
            if (pending) return;
            pending = true;
            bg().postDelayed(this::scanSafe, Math.max(150, 550 - (now - lastScan)));
        } catch (Throwable ignored) { pending = false; }
    }

    private void scanSafe() {
        try { scanNow(); } catch (Throwable t) { pending = false; }
    }

    private static boolean in(String pkg, String[] list) {
        for (String s : list) if (pkg.equals(s)) return true;
        return false;
    }

    private boolean skip(String pkg) {
        if (in(pkg, SKIP_PKG) || ignorePkgs.contains(pkg.toLowerCase(Locale.ROOT))) return true;
        return pkg.contains("inputmethod") || pkg.contains("keyboard") || pkg.contains("launcher");
    }

    private void scanNow() {
        pending = false;
        lastScan = SystemClock.uptimeMillis();
        if (overlay != null) return;
        if (SystemClock.uptimeMillis() - lastBlock < 2000) return;
        AccessibilityNodeInfo root;
        try { root = getRootInActiveWindow(); } catch (Exception ex) { return; }
        if (root == null) return;
        CharSequence rp = root.getPackageName();
        String pkg = rp == null ? lastPkg : rp.toString();
        if (skip(pkg)) return;
        StringBuilder field = new StringBuilder(512), page = new StringBuilder(4096);
        int[] count = {0};
        scanDeadline = SystemClock.uptimeMillis() + 350;   // zyada se zyada 0.35 second
        collect(root, field, page, count, 0);
        String hit = decide(pkg, field.toString(), page.toString());
        if (hit != null) block(pkg, hit);
    }

    private volatile long scanDeadline = 0;

    /** Address bar / search box alag, baaqi screen alag */
    private void collect(AccessibilityNodeInfo n, StringBuilder field, StringBuilder page, int[] count, int depth) {
        if (n == null || count[0] > 1200 || depth > 40 || page.length() > 40000 || SystemClock.uptimeMillis() > scanDeadline) return;
        count[0]++;
        try {
            CharSequence t = n.getText();
            String id = n.getViewIdResourceName();
            String idl = id == null ? "" : id.toLowerCase(Locale.ROOT);
            boolean isField = n.isEditable() || idl.contains("url") || idl.contains("address")
                    || idl.contains("search") || idl.contains("query") || idl.contains("omnibox") || idl.contains("location_bar");
            if (t != null && t.length() > 0) (isField ? field : page).append(t).append(" \n ");
            CharSequence d = n.getContentDescription();
            if (d != null && d.length() > 0 && d.length() < 400) page.append(d).append(" \n ");
            for (int i = 0; i < n.getChildCount(); i++) {
                AccessibilityNodeInfo ch = n.getChild(i);
                if (ch != null) collect(ch, field, page, count, depth + 1);
            }
        } catch (Throwable ignored) {}
    }

    private static String find(Pattern p, CharSequence text) {
        if (p == null || text == null || text.length() < 3) return null;
        Matcher m = p.matcher(text);
        return m.find() ? m.group() : null;
    }

    /** Jo aap khud likhte / dhoondte hain */
    private String matchField(String t) {
        build(this);
        String hit = find(pDomain, t);
        if (hit == null) hit = find(pUrlOnly, t);
        if (hit != null) return hit;
        if (find(pSafe, t) != null) return null;   // "porn addiction se kaise bachein" — theek hai
        hit = find(pStrong, t);
        if (hit == null) hit = find(pWeak, t);
        return hit;
    }

    String decide(String pkg, String field, String page) {
        build(this);
        // 1) pakki websites — har jagah
        String hit = find(pDomain, field);
        if (hit == null) hit = find(pDomain, page);
        if (hit != null) return hit;
        // 1b) aap ke apne / admin ke alfaaz — har jagah
        hit = findCustom(field);
        if (hit == null) hit = findCustom(page);
        if (hit != null) return hit;
        // 2) address bar / search box
        hit = matchField(field);
        if (hit != null) return hit;
        // 3) baaqi screen — chat apps chhor kar, sirf wazeh jumle, islah wala mazmoon nahin
        if (in(pkg, CHAT)) return null;
        if (find(pSafe, page) != null) return null;
        hit = find(pStrong, page);
        if (hit != null) return hit;
        // Facebook/Instagram/TikTok/YouTube: 2 alag aam alfaaz; browser: 3
        boolean social = in(pkg, SOCIAL);
        if ((social || in(pkg, BROWSERS)) && pWeak != null) {
            int need = social ? 2 : 3;
            Matcher m = pWeak.matcher(page);
            Set<String> seen = new HashSet<>();
            while (m.find() && seen.size() < need) seen.add(m.group().toLowerCase(Locale.ROOT));
            if (seen.size() >= need) return seen.iterator().next();
        }
        return null;
    }

    private void block(String pkg, String hit) {
        long now = SystemClock.uptimeMillis();
        if (now - lastBlock < 2000) return;
        lastBlock = now;
        try { performGlobalAction(GLOBAL_ACTION_BACK); } catch (Exception ignored) {}
        SharedPreferences sp = prefs(this);
        String day = dayKey();
        int today = day.equals(sp.getString("day", "")) ? sp.getInt("today", 0) : 0;
        sp.edit().putString("day", day).putInt("today", today + 1)
                .putInt("total", sp.getInt("total", 0) + 1)
                .putLong("lastAt", System.currentTimeMillis())
                .putString("lastPkg", pkg).putString("lastHit", hit.toLowerCase(Locale.ROOT).trim()).apply();
        h.postDelayed(() -> showOverlay(pkg), 200);
    }

    /* ---------- Block screen: Accessibility overlay — Xiaomi/POCO bhi isay rok nahin sakte ---------- */
    private android.view.View overlay;
    private ShieldView overlayView;

    private void showOverlay(String pkg) {
        if (overlay != null) return;
        try {
            final android.view.WindowManager wm = (android.view.WindowManager) getSystemService(WINDOW_SERVICE);
            android.view.WindowManager.LayoutParams lp = new android.view.WindowManager.LayoutParams(
                    android.view.WindowManager.LayoutParams.MATCH_PARENT,
                    android.view.WindowManager.LayoutParams.MATCH_PARENT,
                    android.view.WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                    android.view.WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                            | android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
                    android.graphics.PixelFormat.OPAQUE);
            lp.gravity = android.view.Gravity.TOP;
            overlayView = new ShieldView(this);
            android.widget.FrameLayout root = new android.widget.FrameLayout(this) {
                @Override
                public boolean dispatchKeyEvent(android.view.KeyEvent ev) {
                    if (ev.getKeyCode() == android.view.KeyEvent.KEYCODE_BACK) return true; // back se gandi app wapas nahin
                    return super.dispatchKeyEvent(ev);
                }
            };
            root.addView(overlayView.build(new ShieldView.Actions() {
                public void home() { closeOverlay(true); }
                public void sos() {
                    closeOverlay(true);
                    try {
                        Intent i = new Intent(ShieldService.this, MainActivity.class);
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                        i.putExtra("open", "sos");
                        startActivity(i);
                    } catch (Exception ignored) {}
                }
            }));
            root.setFocusableInTouchMode(true);
            wm.addView(root, lp);
            root.requestFocus();
            overlay = root;
            try { performGlobalAction(GLOBAL_ACTION_HOME); } catch (Exception ignored) {}  // peeche gandi app band
        } catch (Throwable t) {
            overlay = null;
            // aakhri koshish: purana tareeqa
            try {
                Intent i = new Intent(this, ShieldActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                startActivity(i);
            } catch (Exception e) {
                try { performGlobalAction(GLOBAL_ACTION_HOME); } catch (Exception ig) {}
            }
        }
    }

    private void closeOverlay(boolean goHome) {
        if (overlayView != null) overlayView.cancel();
        if (overlay != null) {
            try { ((android.view.WindowManager) getSystemService(WINDOW_SERVICE)).removeView(overlay); } catch (Exception ignored) {}
        }
        overlay = null; overlayView = null;
        lastBlock = SystemClock.uptimeMillis();
        if (goHome) try { performGlobalAction(GLOBAL_ACTION_HOME); } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        closeOverlay(false);
        try { unregisterReceiver(rx); } catch (Exception ignored) {}
        if (instance == this) instance = null;
        try { if (bgThread != null) bgThread.quitSafely(); } catch (Throwable ignored) {}
        super.onDestroy();
    }

    /** App ke "Block screen dekhein" button ke liye */
    static ShieldService instance;
    static boolean testOverlay() {
        ShieldService s = instance;
        if (s == null) return false;
        s.h.post(() -> s.showOverlay("test"));
        return true;
    }

    /** Shield band ho jaye (phone ne maar diya) to notification: "dobara ON karein" — har 30 minute mein zyada se zyada ek dafa */
    static void watchdog(Context c) {
        SharedPreferences sp = prefs(c);
        if (!sp.getBoolean("wasOn", false) || !sp.getBoolean("on", true) || isEnabledInSystem(c)) return;
        long now = System.currentTimeMillis();
        if (now - sp.getLong("dogAt", 0) < 30 * 60 * 1000L) return;
        sp.edit().putLong("dogAt", now).apply();
        android.app.NotificationManager nm = (android.app.NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        if (android.os.Build.VERSION.SDK_INT >= 26)
            nm.createNotificationChannel(new android.app.NotificationChannel("shield_alert", "Shield alert", android.app.NotificationManager.IMPORTANCE_HIGH));
        Intent i = new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        android.app.PendingIntent pi = android.app.PendingIntent.getActivity(c, 4402, i,
                android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
        android.app.Notification.Builder b = android.os.Build.VERSION.SDK_INT >= 26
                ? new android.app.Notification.Builder(c, "shield_alert") : new android.app.Notification.Builder(c);
        b.setSmallIcon(c.getApplicationInfo().icon)
         .setContentTitle("⚠️ Bachao Shield band ho gaya")
         .setContentText("Phone ne Shield band kar diya — yahan tap kar ke dobara ON karein 🛡️")
         .setAutoCancel(true).setContentIntent(pi);
        nm.notify(4402, b.build());
    }

    static String dayKey() {
        Calendar c = Calendar.getInstance();
        return c.get(Calendar.YEAR) + "-" + (c.get(Calendar.MONTH) + 1) + "-" + c.get(Calendar.DAY_OF_MONTH);
    }

    @Override
    public void onInterrupt() {}
}
