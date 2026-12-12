package hu.corridor1000d;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Handler;
import android.widget.Toast;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/**
 * HOLLOW – Android burkoló.
 * A játék beépítve, offline is fut. Önálló frissítés:
 *  - a játék (index.html): induláskor, minden visszatéréskor és játék közben 10 percenként letölti a legfrissebbet a
 *    GitHub main ágáról; ha változott, a főmenüben azonnal betölti (ha épp játszol, a főmenübe lépéskor);
 *  - maga az app (APK): a download/apk-version.json alapján, ha újabb APK van a repóban, felajánlja a letöltést
 *    (az Android a telepítést mindig megerősítteti).
 */
public class MainActivity extends Activity {
    private static final String UPDATE_URL =
            "https://raw.githubusercontent.com/strattila90-hue/ALONE-IN-THE-CORRIDOR-1000-DAYS/main/index.html";
    private static final String APK_INFO_URL =
            "https://raw.githubusercontent.com/strattila90-hue/ALONE-IN-THE-CORRIDOR-1000-DAYS/main/download/apk-version.json";
    private static final long CHECK_EVERY_MS = 10 * 60 * 1000L;
    private WebView web;
    private File cached;
    private long loadedStamp = 0;      // a betöltött játékfájl ideje (0 = beépített)
    private long lastCheck = 0;
    private boolean checking = false, apkAsked = false;
    private final Handler handler = new Handler();
    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (System.currentTimeMillis() - lastCheck > CHECK_EVERY_MS) checkForUpdate();
            else if (pendingUpdate()) reloadIfOnMenu();
            handler.postDelayed(this, 20000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE); // mindig fekvő (nagyobb játéktér)
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#05070b"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !url.startsWith("file:");
            }
        });
        setContentView(web);
        hideSystemUi();

        cached = new File(new File(getFilesDir(), "game"), "index.html");
        if (cached.exists() && cached.length() > 50000) { loadedStamp = cached.lastModified(); web.loadUrl("file://" + cached.getAbsolutePath()); }
        else web.loadUrl("file:///android_asset/index.html");
        checkForUpdate();
        checkApkUpdate();
    }

    private boolean pendingUpdate() {
        return cached != null && cached.exists() && cached.length() > 50000 && cached.lastModified() != loadedStamp;
    }

    private void checkForUpdate() {
        if (checking) return;
        checking = true;
        lastCheck = System.currentTimeMillis();
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection c = null;
                try {
                    // ETag: ha a játék nem változott, a szerver 304-et ad, és nem töltünk le 4-5 MB-ot feleslegesen
                    final android.content.SharedPreferences sp = getSharedPreferences("upd", MODE_PRIVATE);
                    c = (HttpURLConnection) new URL(UPDATE_URL).openConnection();
                    c.setConnectTimeout(8000);
                    c.setReadTimeout(15000);
                    c.setUseCaches(false);
                    String et = sp.getString("etag", null);
                    if (et != null && cached.exists()) c.setRequestProperty("If-None-Match", et);
                    int code = c.getResponseCode();
                    if (code == 304) {
                        if (pendingUpdate()) runOnUiThread(new Runnable() { @Override public void run() { reloadIfOnMenu(); } });
                        return;
                    }
                    if (code != 200) return;
                    final String newTag = c.getHeaderField("ETag");
                    InputStream in = c.getInputStream();
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    in.close();
                    byte[] data = out.toByteArray();
                    String head = new String(data, 0, Math.min(data.length, 4000), "UTF-8");
                    if (data.length < 50000 || !(head.contains("HOLLOW") || head.contains("ALONE IN THE CORRIDOR"))) return;
                    String tail = new String(data, Math.max(0, data.length - 200), Math.min(200, data.length), "UTF-8");
                    if (!tail.contains("</html>")) return;
                    if (cached.exists() && cached.length() == data.length && sameAs(cached, data)) {
                        if (newTag != null) sp.edit().putString("etag", newTag).apply();
                        if (pendingUpdate()) runOnUiThread(new Runnable() { @Override public void run() { reloadIfOnMenu(); } });
                        return;
                    }
                    File dir = cached.getParentFile();
                    if (!dir.exists()) dir.mkdirs();
                    File tmp = new File(dir, "index.tmp");
                    FileOutputStream fo = new FileOutputStream(tmp);
                    fo.write(data);
                    fo.close();
                    if (!tmp.renameTo(cached)) return;
                    if (newTag != null) sp.edit().putString("etag", newTag).apply();
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() { reloadIfOnMenu(); }
                    });
                } catch (Exception ignored) {
                } finally {
                    if (c != null) c.disconnect();
                    checking = false;
                }
            }
        }).start();
    }

    /** Új APK a repóban? (download/apk-version.json: {"versionCode":N,"versionName":"x","url":"..."}) */
    private void checkApkUpdate() {
        if (apkAsked) return;
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(APK_INFO_URL + "?t=" + System.currentTimeMillis()).openConnection();
                    c.setConnectTimeout(8000);
                    c.setReadTimeout(8000);
                    c.setUseCaches(false);
                    if (c.getResponseCode() != 200) return;
                    InputStream in = c.getInputStream();
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[4096];
                    int n;
                    while ((n = in.read(buf)) > 0 && out.size() < 65536) out.write(buf, 0, n);
                    in.close();
                    final JSONObject j = new JSONObject(out.toString("UTF-8"));
                    int mine = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                    final int latest = j.optInt("versionCode", 0);
                    final String url = j.optString("url", "");
                    final String name = j.optString("versionName", "");
                    if (latest <= mine || !url.startsWith("https://github.com/strattila90-hue/")) return;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() { askApkUpdate(name, url); }
                    });
                } catch (Exception ignored) {
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        }).start();
    }

    private void askApkUpdate(String name, final String url) {
        if (apkAsked || isFinishing()) return;
        apkAsked = true;
        new AlertDialog.Builder(this)
                .setTitle("Új app-verzió: " + name)
                .setMessage("Elérhető az app új verziója. Letöltöd most? A letöltés után koppints a fájlra, és telepítsd a mostani fölé (a mentésed megmarad).")
                .setPositiveButton("LETÖLTÉS", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int w) {
                        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
                    }
                })
                .setNegativeButton("KÉSŐBB", null)
                .show();
    }

    private static boolean sameAs(File f, byte[] data) {
        try {
            java.io.FileInputStream in = new java.io.FileInputStream(f);
            byte[] old = new byte[(int) f.length()];
            int off = 0, n;
            while (off < old.length && (n = in.read(old, off, old.length - off)) > 0) off += n;
            in.close();
            return java.util.Arrays.equals(old, data);
        } catch (Exception e) {
            return false;
        }
    }

    private void reloadIfOnMenu() {
        web.evaluateJavascript(
                "(function(){var s=document.getElementById('start-screen');if(document.querySelector('#intro-screen.on'))return 'game';return s&&s.classList.contains('active')?'menu':'game';})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String v) {
                        if (v != null && v.contains("menu") && pendingUpdate()) {
                            loadedStamp = cached.lastModified();
                            web.loadUrl("file://" + cached.getAbsolutePath());
                            Toast.makeText(MainActivity.this, "Játék frissítve", Toast.LENGTH_SHORT).show();
                        }
                    }
                });
    }

    private void hideSystemUi() {
        if (Build.VERSION.SDK_INT >= 19) {
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
                "(function(){function a(id){var e=document.getElementById(id);return e&&e.classList.contains('active');}"
                        + "if(document.querySelector('#intro-screen.on')){document.getElementById('btn-intro-skip').click();return 'ok';}"
                        + "if(a('menu-modal')){document.getElementById('btn-back-game').click();return 'ok';}"
                        + "if(a('gameover-screen')){document.getElementById('btn-go-menu').click();return 'ok';}"
                        + "if(a('start-screen')){var m=document.getElementById('mv-main');"
                        + "if(m&&!m.classList.contains('active')){var b=document.querySelector('#start-screen .menu-view.active .back-btn');if(b){b.click();return 'ok';}}return 'exit';}"
                        + "document.getElementById('btn-pause').click();return 'ok';})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String v) {
                        if (v != null && v.contains("exit")) finish();
                    }
                });
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        handler.removeCallbacks(tick);
    }

    @Override
    protected void onResume() {
        super.onResume();
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        web.onResume();
        hideSystemUi();
        // visszatéréskor azonnal ellenőriz (ha 1 perce nem tette), utána játék közben is rendszeresen
        if (System.currentTimeMillis() - lastCheck > 60000) checkForUpdate();
        else if (pendingUpdate()) reloadIfOnMenu();
        handler.removeCallbacks(tick);
        handler.postDelayed(tick, 20000);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
