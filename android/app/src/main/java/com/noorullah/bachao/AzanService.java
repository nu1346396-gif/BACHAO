package com.noorullah.bachao;

import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

import java.io.File;

/** Namaz ke waqt poori azaan — user ki apni file (foreground service, "Rokein" button ke saath) */
public class AzanService extends Service {
    static final String STOP = "com.noorullah.bachao.AZAN_STOP";
    private MediaPlayer mp;
    private final Handler h = new Handler(Looper.getMainLooper());

    static void start(Context c) {
        Intent i = new Intent(c, AzanService.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    static void stop(Context c) {
        Intent i = new Intent(c, AzanService.class);
        i.setAction(STOP);
        try { c.startService(i); } catch (Exception e) { c.stopService(new Intent(c, AzanService.class)); }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        AlarmScheduler.createChannels(this);
        String L = AlarmScheduler.lang(this);
        String title = "en".equals(L) ? "🕌 Adhan" : ("ur".equals(L) ? "🕌 اذان" : "🕌 Azaan");
        String stopTxt = "en".equals(L) ? "⏹ Stop" : ("ur".equals(L) ? "⏹ روکیں" : "⏹ Rokein");
        Intent si = new Intent(this, AzanService.class);
        si.setAction(STOP);
        PendingIntent spi = PendingIntent.getService(this, 2001, si, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, AlarmScheduler.CH_QUIET)
                .setSmallIcon(R.drawable.ic_stat_bachao)
                .setColor(0xFF13836C)
                .setContentTitle(title)
                .setContentText("اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ")
                .setSilent(true)
                .setOngoing(true)
                .setContentIntent(AlarmScheduler.openApp(this, "namaz"))
                .addAction(0, stopTxt, spi);
        try {
            ServiceCompat.startForeground(this, AlarmScheduler.ID_AZAN, b.build(),
                    Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (intent != null && STOP.equals(intent.getAction())) { finishNow(); return START_NOT_STICKY; }
        if (mp != null) return START_NOT_STICKY; // pehle se chal rahi hai
        File f = new File(getFilesDir(), "custom_azan");
        if (!f.exists()) { finishNow(); return START_NOT_STICKY; }
        try {
            mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            mp.setDataSource(f.getAbsolutePath());
            mp.setOnCompletionListener(m -> finishNow());
            mp.setOnErrorListener((m, w, x) -> { finishNow(); return true; });
            mp.prepare();
            mp.start();
            h.postDelayed(this::finishNow, 7 * 60000L); // hifazati had: 7 minute
        } catch (Exception e) { finishNow(); }
        return START_NOT_STICKY;
    }

    private void finishNow() {
        h.removeCallbacksAndMessages(null);
        try { if (mp != null) { mp.stop(); mp.release(); } } catch (Exception ignored) {}
        mp = null;
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        try { if (mp != null) mp.release(); } catch (Exception ignored) {}
        mp = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
