package com.noorullah.bachao;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.CountDownTimer;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Random;

/** Block screen ka design — overlay (Shield) aur ShieldActivity dono yahi istemal karte hain */
class ShieldView {

    /** {Arabic, Roman Urdu, English, Urdu, hawala} — sab mustanad */
    static final String[][] MSG = {
        {"أَلَمْ يَعْلَم بِأَنَّ اللَّهَ يَرَىٰ",
         "Kya woh nahin jaanta ke Allah dekh raha hai?",
         "Does he not know that Allah sees?",
         "کیا وہ نہیں جانتا کہ اللہ دیکھ رہا ہے؟", "Surah Al-Alaq 96:14"},
        {"وَلَا تَقْرَبُوا الزِّنَىٰ ۖ إِنَّهُ كَانَ فَاحِشَةً وَسَاءَ سَبِيلًا",
         "Aur zina ke qareeb bhi na jao, beshak woh behayai hai aur bahut bura rasta hai.",
         "Do not go near adultery. It is indecency and an evil way.",
         "اور زنا کے قریب بھی نہ جاؤ، بے شک وہ بے حیائی اور بہت برا راستہ ہے۔", "Surah Al-Isra 17:32"},
        {"قُل لِّلْمُؤْمِنِينَ يَغُضُّوا مِنْ أَبْصَارِهِمْ وَيَحْفَظُوا فُرُوجَهُمْ",
         "Momin mardon se keh do ke apni nigahein neechi rakhein aur apni sharmgahon ki hifazat karein.",
         "Tell the believing men to lower their gaze and guard their private parts.",
         "مومن مردوں سے کہہ دو کہ اپنی نگاہیں نیچی رکھیں اور اپنی شرمگاہوں کی حفاظت کریں۔", "Surah An-Nur 24:30"},
        {"يَعْلَمُ خَائِنَةَ الْأَعْيُنِ وَمَا تُخْفِي الصُّدُورُ",
         "Allah aankhon ki khayanat aur seenon mein chhupi baaton ko jaanta hai.",
         "He knows the betrayal of the eyes and what the chests conceal.",
         "اللہ آنکھوں کی خیانت اور سینوں کے چھپے رازوں کو جانتا ہے۔", "Surah Ghafir 40:19"},
        {"",
         "Rasoolullah ﷺ ne farmaya: Jo mujhe apni zabaan aur apni sharmgah ki hifazat ki zamanat de, main usay Jannat ki zamanat deta hoon.",
         "The Prophet ﷺ said: Whoever guarantees me what is between his jaws and between his legs, I guarantee him Paradise.",
         "رسول اللہ ﷺ نے فرمایا: جو مجھے اپنی زبان اور شرمگاہ کی حفاظت کی ضمانت دے، میں اسے جنت کی ضمانت دیتا ہوں۔", "Sahih Bukhari 6474"},
        {"",
         "Rasoolullah ﷺ ne farmaya: Aankhon ka zina (haraam cheez) dekhna hai.",
         "The Prophet ﷺ said: The zina of the eyes is looking (at what is forbidden).",
         "رسول اللہ ﷺ نے فرمایا: آنکھوں کا زنا (حرام) دیکھنا ہے۔", "Sahih Bukhari 6243, Sahih Muslim 2657"},
        {"",
         "Rasoolullah ﷺ ne farmaya: Allah ko ghairat aati hai, aur Allah ki ghairat yeh hai ke momin woh kaam kare jo Allah ne haraam kiya hai.",
         "The Prophet ﷺ said: Allah has ghayrah, and His ghayrah is that a believer does what Allah has forbidden.",
         "رسول اللہ ﷺ نے فرمایا: اللہ کو غیرت آتی ہے، اور اللہ کی غیرت یہ ہے کہ مومن وہ کام کرے جو اللہ نے حرام کیا۔", "Sahih Bukhari 5223"},
        {"",
         "Rasoolullah ﷺ ne farmaya: Haya imaan ka hissa hai.",
         "The Prophet ﷺ said: Modesty is a part of faith.",
         "رسول اللہ ﷺ نے فرمایا: حیا ایمان کا حصہ ہے۔", "Sahih Bukhari 24"},
        {"",
         "Saat log Arsh ke saaye mein honge — un mein woh shakhs jise khoobsurat aur izzat wali aurat ne bulaya aur usne kaha: Main Allah se darta hoon.",
         "Seven will be shaded by Allah — among them a man called by a beautiful woman of status who says: I fear Allah.",
         "سات لوگ عرش کے سائے میں ہوں گے — ان میں وہ شخص جسے خوبصورت عورت نے بلایا اور اس نے کہا: میں اللہ سے ڈرتا ہوں۔", "Sahih Bukhari 660"},
        {"",
         "Ae jawano! Jo nikah ki taqat rakhe woh nikah kare, aur jo na rakhe woh roza rakhe — roza uske liye dhaal hai.",
         "O young people! Whoever can marry should marry, and whoever cannot should fast — it is a shield for him.",
         "اے جوانو! جو نکاح کی طاقت رکھے وہ نکاح کرے، اور جو نہ رکھے وہ روزہ رکھے — روزہ اس کے لیے ڈھال ہے۔", "Sahih Bukhari 5066"},
    };


    interface Actions { void home(); void sos(); }

    private final Context c;
    private final int li;
    CountDownTimer timer;

    ShieldView(Context c) {
        this.c = c;
        String lang = AlarmScheduler.prefs(c).getString("lang", "ro");
        li = "en".equals(lang) ? 2 : ("ur".equals(lang) ? 3 : 1);
    }

    String pick(String ro, String en, String ur) { return li == 2 ? en : (li == 3 ? ur : ro); }

    View build(Actions act) {
        SharedPreferences sp = ShieldService.prefs(c);
        int idx = sp.getInt("next", new Random().nextInt(MSG.length)) % MSG.length;
        String[] m = MSG[idx];
        int today = Math.max(1, sp.getInt("today", 1));

        // Admin / app ka "Gunah aur Azaab" mazmoon (agar mojood ho)
        JSONObject gz = null;
        try {
            JSONArray arr = new JSONArray(sp.getString("content", "[]"));
            if (arr.length() > 0) gz = arr.optJSONObject(sp.getInt("nextG", new Random().nextInt(arr.length())) % arr.length());
            sp.edit().putInt("next", idx + 1).putInt("nextG", sp.getInt("nextG", 0) + 1).apply();
        } catch (Exception e) { sp.edit().putInt("next", idx + 1).apply(); }

        ScrollView sv = new ScrollView(c);
        sv.setFillViewport(true);
        sv.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#0b3d33"), Color.parseColor("#0f5c4d"), Color.parseColor("#07261f")}));
        LinearLayout col = new LinearLayout(c);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        col.setPadding(dp(22), dp(44), dp(22), dp(32));
        sv.addView(col);

        col.addView(text("🛡️ " + pick("Bachao Shield", "Bachao Shield", "بچاؤ شیلڈ"), 14, "#a9cfc3", false));
        TextView allah = text("ٱللّٰه", 92, "#ffe29a", true);
        allah.setShadowLayer(30, 0, 0, Color.parseColor("#e8b54d"));
        col.addView(allah);
        col.addView(text(pick("Allah dekh raha hai", "Allah is watching", "اللہ دیکھ رہا ہے"), 24, "#ffffff", true));
        col.addView(space(8));
        col.addView(text(pick("Rukiye — yeh cheez aap ke liye theek nahin. Shaitan haar gaya, aap jeet gaye. 💚",
                "Stop — this is not good for you. Shaytan lost, you won. 💚",
                "رکیے — یہ چیز آپ کے لیے ٹھیک نہیں۔ شیطان ہار گیا، آپ جیت گئے۔ 💚"), 15, "#f2fbf7", false));
        col.addView(space(16));

        LinearLayout card = card("#1AFFFFFF", "#55e8b54d");
        if (!m[0].isEmpty()) { TextView ar = text(m[0], 25, "#ffe29a", false); ar.setLineSpacing(dp(8), 1f); card.addView(ar); card.addView(space(8)); }
        TextView tr = text(m[li], 17, "#ffffff", false); tr.setLineSpacing(dp(4), 1f); card.addView(tr);
        card.addView(space(8));
        card.addView(text("— " + m[4], 13, "#e8b54d", true));
        col.addView(card);

        if (gz != null) {
            col.addView(space(14));
            LinearLayout w = card("#33e85d4a", "#88e85d4a");
            w.addView(text("🔥 " + gz.optString("e", "") + " " + gz.optString("t", ""), 18, "#ffd2c9", true));
            w.addView(space(6));
            TextView az = text(gz.optString("az", ""), 15, "#ffffff", false); az.setLineSpacing(dp(3), 1f); w.addView(az);
            String ref = gz.optString("ref", "");
            if (!ref.isEmpty()) w.addView(text("— " + ref, 12, "#ffb4a6", false));
            JSONArray b = gz.optJSONArray("bachao");
            if (b != null && b.length() > 0) {
                w.addView(space(10));
                w.addView(text(pick("✅ Bachne ka tareeqa", "✅ How to stay safe", "✅ بچنے کا طریقہ"), 15, "#9ff0cf", true));
                for (int i = 0; i < Math.min(4, b.length()); i++) {
                    TextView li2 = text("• " + b.optString(i), 14, "#e8fff6", false);
                    li2.setGravity(Gravity.START);
                    w.addView(li2);
                }
            }
            col.addView(w);
        }
        col.addView(space(16));
        col.addView(text(pick("Abhi parhiye:", "Recite now:", "ابھی پڑھیے:"), 13, "#a9cfc3", false));
        col.addView(text("أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ\nأَسْتَغْفِرُ اللَّهَ", 21, "#ffe29a", false));
        col.addView(space(12));
        col.addView(text(pick("Aaj Allah ne aapko " + today + " dafa bachaya 🤲",
                "Allah saved you " + today + " time(s) today 🤲",
                "آج اللہ نے آپ کو " + today + " دفعہ بچایا 🤲"), 14, "#a9cfc3", false));
        col.addView(space(20));

        final Button home = button("", "#e8b54d", "#0b3d33");
        home.setEnabled(false);
        home.setOnClickListener(v -> act.home());
        col.addView(home);
        col.addView(space(10));
        Button sos = button(pick("🆘 SOS — madad chahiye", "🆘 SOS — I need help", "🆘 SOS — مدد چاہیے"), "#33ffffff", "#ffffff");
        sos.setOnClickListener(v -> act.sos());
        col.addView(sos);
        col.addView(space(14));
        col.addView(text(pick("Ghalti se block hua? Siraaj → Bachao Shield → \"Aakhri block\" se theek karein.",
                "Blocked by mistake? Fix it in Siraaj → Bachao Shield → \"Last block\".",
                "غلطی سے بلاک ہوا؟ سراج ← بچاؤ شیلڈ ← \"آخری بلاک\" سے ٹھیک کریں۔"), 12, "#a9cfc3", false));

        vibrate();
        timer = new CountDownTimer(8000, 1000) {
            public void onTick(long left) {
                long s = (left + 999) / 1000;
                home.setText(pick("Astaghfirullah parhiye… " + s, "Say Astaghfirullah… " + s, "استغفراللہ پڑھیے… " + s));
            }
            public void onFinish() {
                home.setEnabled(true);
                home.setText(pick("🤲 A'oozu billah — wapas chalein", "🤲 A'oozu billah — go back", "🤲 اعوذ باللہ — واپس چلیں"));
            }
        }.start();
        return sv;
    }

    void cancel() { if (timer != null) timer.cancel(); }

    private void vibrate() {
        try {
            Vibrator v = (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(300, 180));
            else v.vibrate(300);
        } catch (Exception ignored) {}
    }

    private LinearLayout card(String bg, String stroke) {
        LinearLayout card = new LinearLayout(c);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(16), dp(18), dp(16));
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(bg));
        g.setStroke(dp(1), Color.parseColor(stroke));
        g.setCornerRadius(dp(22));
        card.setBackground(g);
        card.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return card;
    }

    int dp(int v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()); }

    private View space(int h) { View v = new View(c); v.setLayoutParams(new LinearLayout.LayoutParams(1, dp(h))); return v; }

    private TextView text(String s, int sp, String color, boolean bold) {
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(Color.parseColor(color));
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return t;
    }

    private Button button(String s, String bgc, String fg) {
        Button bt = new Button(c);
        bt.setText(s);
        bt.setAllCaps(false);
        bt.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        bt.setTypeface(Typeface.DEFAULT_BOLD);
        bt.setTextColor(Color.parseColor(fg));
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(bgc));
        g.setCornerRadius(dp(18));
        bt.setBackground(g);
        bt.setPadding(dp(16), dp(14), dp(16), dp(14));
        bt.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return bt;
    }
}
