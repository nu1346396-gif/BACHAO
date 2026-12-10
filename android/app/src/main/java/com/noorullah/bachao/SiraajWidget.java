package com.noorullah.bachao;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

import java.util.Calendar;

/** Home screen widget: agli namaz + waqt + saaf streak */
public class SiraajWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { render(c, m, ids); }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, SiraajWidget.class));
        if (ids != null && ids.length > 0) render(c, m, ids);
    }

    static void render(Context c, AppWidgetManager m, int[] ids) {
        String L = AlarmScheduler.lang(c);
        String[] names = "ur".equals(L) ? new String[]{"فجر", "ظہر", "عصر", "مغرب", "عشاء"} : ("en".equals(L) ? new String[]{"Fajr", "Dhuhr", "'Asr", "Maghrib", "'Isha"} : new String[]{"Fajr", "Zuhr", "Asr", "Maghrib", "Isha"});
        String label = "ur".equals(L) ? "اگلی نماز" : ("en".equals(L) ? "Next prayer" : "Agli namaz");
        String name = "—", time = "";
        try {
            long now = System.currentTimeMillis();
            outer:
            for (int dd = 0; dd < 2; dd++) {
                Calendar day = Calendar.getInstance(); day.add(Calendar.DAY_OF_YEAR, dd);
                long[] t = AlarmScheduler.dayTimes(c, day);
                long[] st = {t[0], t[2], t[3], t[4], t[5]};
                for (int i = 0; i < 5; i++) if (st[i] > now) {
                    name = (i == 1 && day.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY) ? ("ur".equals(L) ? "جمعہ" : "Jumu'ah") : names[i];
                    time = AlarmScheduler.fmtTime(st[i]);
                    break outer;
                }
            }
        } catch (Exception ignored) {}
        String streak = "🔥 " + AlarmScheduler.streakText(c);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_siraaj);
            v.setTextViewText(R.id.wLabel, "🕌 " + label);
            v.setTextViewText(R.id.wName, name);
            v.setTextViewText(R.id.wTime, time);
            v.setTextViewText(R.id.wStreak, streak);
            v.setOnClickPendingIntent(R.id.wRoot, AlarmScheduler.openApp(c, "namaz"));
            try { m.updateAppWidget(id, v); } catch (Exception ignored) {}
        }
    }
}
