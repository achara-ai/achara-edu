package app.lovable.e078637aa891480395552411d46249c5.timer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;

import app.lovable.e078637aa891480395552411d46249c5.MainActivity;

public class TimerOverlayService extends Service {
    public static final String ACTION_UPDATE = "app.lovable.achara.timer.UPDATE";
    public static final String ACTION_STOP = "app.lovable.achara.timer.STOP";
    public static final String ACTION_TOGGLE = "app.lovable.achara.timer.TOGGLE";
    public static final String ACTION_TIMER_ACTION = "app.lovable.achara.timer.ACTION";
    public static final String EXTRA_ENDS_AT = "endsAt";
    public static final String EXTRA_IS_RUNNING = "isRunning";
    public static final String EXTRA_LABEL = "label";
    private static final String CHANNEL_ID = "achara_focus_timer";
    private static final int NOTIFICATION_ID = 4801;

    private WindowManager windowManager;
    private FrameLayout bubble;
    private TextView timeView;
    private TextView controlView;
    private long endsAt;
    private boolean running;
    private long remainingMs;
    private String label = "Focus";
    private final android.os.Handler handler = new android.os.Handler();
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (bubble == null) return;
            if (running && endsAt > 0 && System.currentTimeMillis() >= endsAt) {
                running = false;
                endsAt = 0;
                sendTimerAction("complete");
            }
            render();
            if (running) handler.postDelayed(this, 1000);
        }
    };

    @Override public void onCreate() {
        super.onCreate();
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        createNotificationChannel();
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            removeBubble();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_TOGGLE.equals(action)) {
            running = !running;
            endsAt = running ? System.currentTimeMillis() + Math.max(1, intent.getLongExtra("remainingMs", 1)) : 0;
            sendTimerAction(running ? "resume" : "pause");
        } else if (intent.hasExtra(EXTRA_ENDS_AT)) {
            endsAt = intent.getLongExtra(EXTRA_ENDS_AT, 0);
            running = intent.getBooleanExtra(EXTRA_IS_RUNNING, false);
            remainingMs = intent.getLongExtra("remainingMs", 0L);
            label = intent.getStringExtra(EXTRA_LABEL) == null ? "Focus" : intent.getStringExtra(EXTRA_LABEL);
        }
        if (!Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        startForeground(NOTIFICATION_ID, buildNotification());
        if (bubble == null) createBubble();
        render();
        handler.removeCallbacks(tick);
        if (running) handler.post(tick);
        return START_NOT_STICKY;
    }

    private void createBubble() {
        bubble = new FrameLayout(this);
        bubble.setBackgroundResource(android.R.drawable.dialog_holo_light_frame);
        bubble.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xFFF7EDEF));
        timeView = new TextView(this);
        timeView.setTextColor(0xFF392F32);
        timeView.setTextSize(12);
        timeView.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        timeView.setGravity(Gravity.CENTER);
        bubble.addView(timeView, new FrameLayout.LayoutParams(-1, -1));
        controlView = new TextView(this);
        controlView.setTextColor(0xFF392F32);
        controlView.setTextSize(9);
        controlView.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        controlView.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams controlParams = new FrameLayout.LayoutParams(34, 22, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        bubble.addView(controlView, controlParams);
        controlView.setOnClickListener(v -> {
            if (running) { remainingMs = Math.max(0, endsAt - System.currentTimeMillis()); endsAt = 0; running = false; }
            else if (remainingMs > 0) { endsAt = System.currentTimeMillis() + remainingMs; running = true; }
            sendTimerAction(running ? "resume" : "pause");
            render();
            handler.removeCallbacks(tick);
            if (running) handler.post(tick);
        });
        timeView.setOnClickListener(v -> {
            Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(launch);
            }
        });
        bubble.setOnTouchListener(new View.OnTouchListener() {
            private int startX;
            private int startY;
            private float touchX;
            private float touchY;
            @Override public boolean onTouch(View view, MotionEvent event) {
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    WindowManager.LayoutParams current = (WindowManager.LayoutParams) bubble.getLayoutParams();
                    startX = current.x; startY = current.y; touchX = event.getRawX(); touchY = event.getRawY();
                    return true;
                }
                if (event.getAction() == MotionEvent.ACTION_MOVE) {
                    WindowManager.LayoutParams current = (WindowManager.LayoutParams) bubble.getLayoutParams();
                    current.x = startX + (int) (event.getRawX() - touchX);
                    current.y = startY + (int) (event.getRawY() - touchY);
                    windowManager.updateViewLayout(bubble, current);
                    return true;
                }
                return false;
            }
        });
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(76, 76, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.TOP | Gravity.END;
        params.x = 24; params.y = 180;
        windowManager.addView(bubble, params);
    }

    private void render() {
        if (timeView == null) return;
        long seconds = running ? Math.max(0, (endsAt - System.currentTimeMillis() + 999) / 1000) : (remainingMs + 999) / 1000;
        timeView.setText(seconds > 0 ? String.format(java.util.Locale.getDefault(), "%02d:%02d", seconds / 60, seconds % 60) : label);
        controlView.setText(running ? "Ⅱ" : "▶");
        controlView.setContentDescription(running ? "Pause timer" : "Resume timer");
    }

    private Notification buildNotification() {
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent pending = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("Āchāra focus timer")
                .setContentText(running ? "Your focus timer is running" : "Your focus timer is paused")
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentIntent(pending)
                .setOngoing(true)
                .build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Focus timer", NotificationManager.IMPORTANCE_LOW);
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    private void sendTimerAction(String action) {
        Intent event = new Intent(ACTION_TIMER_ACTION);
        event.setPackage(getPackageName());
        event.putExtra("timerAction", action);
        sendBroadcast(event);
    }

    private void removeBubble() {
        handler.removeCallbacks(tick);
        if (bubble != null) {
            windowManager.removeView(bubble);
            bubble = null; timeView = null; controlView = null;
        }
    }

    @Override public void onDestroy() { removeBubble(); super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
