package com.noorullah.bachao;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;

/** Block screen (test ke liye / fallback) — design ShieldView mein hai */
public class ShieldActivity extends Activity {
    private ShieldView sv;
    private boolean canLeave = false;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.setStatusBarColor(Color.parseColor("#0b3d33"));
        w.setNavigationBarColor(Color.parseColor("#07261f"));
        sv = new ShieldView(this);
        setContentView(sv.build(new ShieldView.Actions() {
            public void home() { goHome(); }
            public void sos() {
                Intent i = new Intent(ShieldActivity.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                i.putExtra("open", "sos");
                startActivity(i);
                finish();
            }
        }));
        getWindow().getDecorView().postDelayed(() -> canLeave = true, 8000);
    }

    private void goHome() {
        try {
            Intent i = new Intent(Intent.ACTION_MAIN);
            i.addCategory(Intent.CATEGORY_HOME);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception ignored) {}
        finish();
    }

    @Override
    public void onBackPressed() { if (canLeave) goHome(); }

    @Override
    protected void onDestroy() { if (sv != null) sv.cancel(); super.onDestroy(); }
}
