package com.noorullah.bachao;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.CountDownTimer;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Random;

/** Block hone par poori screen: Allah ka naam, Quran ki ayat, Hadees aur wapsi ka rasta */
public class ShieldActivity extends Activity {

    /** {Arabic, Roman Urdu, English, Urdu, hawala} — sab mustanad */
    private static final String[][] MSG = {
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

    private Button homeBtn;
    private CountDownTimer timer;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.setStatusBarColor(Color.parseColor("#0b3d33"));
        w.setNavigationBarColor(Color.parseColor("#07261f"));

        String lang = AlarmScheduler.prefs(this).getString("lang", "ro");
        int li = "en".equals(lang) ? 2 : ("ur".equals(lang) ? 3 : 1);
        SharedPreferences sp = ShieldService.prefs(this);
        int idx = sp.getInt("next", new Random().nextInt(MSG.length)) % MSG.length;
        sp.edit().putInt("next", idx + 1).apply();
        String[] m = MSG[idx];
        int today = sp.getInt("today", 1);

        ScrollView sv = new ScrollView(this);
        sv.setFillViewport(true);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#0b3d33"), Color.parseColor("#0f5c4d"), Color.parseColor("#07261f")});
        sv.setBackground(bg);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        col.setPadding(dp(24), dp(48), dp(24), dp(32));
        sv.addView(col);

        col.addView(text("🛡️ " + pick(li, "Bachao Shield", "Bachao Shield", "بچاؤ شیلڈ"), 14, "#a9cfc3", false));
        TextView allah = text("ٱللّٰه", 96, "#ffe29a", true);
        allah.setShadowLayer(30, 0, 0, Color.parseColor("#e8b54d"));
        col.addView(allah);
        col.addView(text(pick(li, "Allah dekh raha hai", "Allah is watching", "اللہ دیکھ رہا ہے"), 24, "#ffffff", true));
        col.addView(space(10));
        col.addView(text(pick(li, "Rukiye — yeh cheez aap ke liye theek nahin. Shaitan haar gaya, aap jeet gaye. 💚",
                "Stop — this is not good for you. Shaytan lost, you won. 💚",
                "رکیے — یہ چیز آپ کے لیے ٹھیک نہیں۔ شیطان ہار گیا، آپ جیت گئے۔ 💚"), 15, "#f2fbf7", false));
        col.addView(space(18));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(18), dp(18), dp(18));
        GradientDrawable cbg = new GradientDrawable();
        cbg.setColor(Color.parseColor("#1AFFFFFF"));
        cbg.setStroke(dp(1), Color.parseColor("#55e8b54d"));
        cbg.setCornerRadius(dp(22));
        card.setBackground(cbg);
        if (!m[0].isEmpty()) {
            TextView ar = text(m[0], 26, "#ffe29a", false);
            ar.setLineSpacing(dp(8), 1f);
            card.addView(ar);
            card.addView(space(8));
        }
        TextView tr = text(m[li], 17, "#ffffff", false);
        tr.setLineSpacing(dp(4), 1f);
        card.addView(tr);
        card.addView(space(8));
        card.addView(text("— " + m[4], 13, "#e8b54d", true));
        col.addView(card);
        col.addView(space(18));

        col.addView(text(pick(li, "Abhi parhiye:", "Recite now:", "ابھی پڑھیے:"), 13, "#a9cfc3", false));
        col.addView(text("أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ\nأَسْتَغْفِرُ اللَّهَ", 22, "#ffe29a", false));
        col.addView(space(14));
        col.addView(text(pick(li, "Aaj Allah ne aapko " + today + " dafa bachaya 🤲",
                "Allah saved you " + today + " time(s) today 🤲",
                "آج اللہ نے آپ کو " + today + " دفعہ بچایا 🤲"), 14, "#a9cfc3", false));
        col.addView(space(22));

        homeBtn = button("", "#e8b54d", "#0b3d33");
        homeBtn.setEnabled(false);
        homeBtn.setOnClickListener(v -> goHome());
        col.addView(homeBtn);
        col.addView(space(10));
        Button sos = button(pick(li, "🆘 SOS — madad chahiye", "🆘 SOS — I need help", "🆘 SOS — مدد چاہیے"), "#33ffffff", "#ffffff");
        sos.setOnClickListener(v -> {
            Intent i = new Intent(this, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            i.putExtra("open", "sos");
            startActivity(i);
            finish();
        });
        col.addView(sos);
        col.addView(space(14));
        col.addView(text(pick(li, "Ghalti se block hua? Siraaj → Bachao Shield → \"Aakhri block\" se theek karein.",
                "Blocked by mistake? Fix it in Siraaj → Bachao Shield → \"Last block\".",
                "غلطی سے بلاک ہوا؟ سراج ← بچاؤ شیلڈ ← \"آخری بلاک\" سے ٹھیک کریں۔"), 12, "#a9cfc3", false));
        setContentView(sv);

        vibrate();
        final int fli = li;
        timer = new CountDownTimer(8000, 1000) {
            public void onTick(long left) {
                long s = (left + 999) / 1000;
                homeBtn.setText(pick(fli, "Astaghfirullah parhiye… " + s, "Say Astaghfirullah… " + s, "استغفراللہ پڑھیے… " + s));
            }
            public void onFinish() {
                homeBtn.setEnabled(true);
                homeBtn.setText(pick(fli, "🤲 A'oozu billah — wapas chalein", "🤲 A'oozu billah — go back", "🤲 اعوذ باللہ — واپس چلیں"));
            }
        }.start();
    }

    private String pick(int li, String ro, String en, String ur) { return li == 2 ? en : (li == 3 ? ur : ro); }

    private void goHome() {
        try {
            Intent i = new Intent(Intent.ACTION_MAIN);
            i.addCategory(Intent.CATEGORY_HOME);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception ignored) {}
        finish();
    }

    /** Back dabane se gandi app par wapas nahin — seedha home */
    @Override
    public void onBackPressed() { if (homeBtn != null && homeBtn.isEnabled()) goHome(); }

    @Override
    protected void onDestroy() { if (timer != null) timer.cancel(); super.onDestroy(); }

    private void vibrate() {
        try {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(300, 180));
            else v.vibrate(300);
        } catch (Exception ignored) {}
    }

    private int dp(int v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    private View space(int h) { View v = new View(this); v.setLayoutParams(new LinearLayout.LayoutParams(1, dp(h))); return v; }

    private TextView text(String s, int sp, String color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(Color.parseColor(color));
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return t;
    }

    private Button button(String s, String bgc, String fg) {
        Button bt = new Button(this);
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
