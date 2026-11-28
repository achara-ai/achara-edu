package app.lovable.e078637aa891480395552411d46249c5.timer;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TimerOverlay")
public class TimerOverlayPlugin extends Plugin {
    private final android.content.BroadcastReceiver actionReceiver = new android.content.BroadcastReceiver() {
        @Override public void onReceive(android.content.Context context, Intent intent) {
            JSObject data = new JSObject();
            data.put("action", intent.getStringExtra("timerAction"));
            notifyListeners("timerAction", data);
        }
    };

    @Override public void load() {
        android.content.IntentFilter filter = new android.content.IntentFilter(TimerOverlayService.ACTION_TIMER_ACTION);
        if (Build.VERSION.SDK_INT >= 33) getContext().registerReceiver(actionReceiver, filter, android.content.Context.RECEIVER_NOT_EXPORTED);
        else getContext().registerReceiver(actionReceiver, filter);
    }

    @PluginMethod public void checkPermission(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", Settings.canDrawOverlays(getContext()));
        call.resolve(result);
    }

    @PluginMethod public void requestPermission(PluginCall call) {
        if (!Settings.canDrawOverlays(getContext())) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod public void update(PluginCall call) {
        if (!Settings.canDrawOverlays(getContext())) { call.reject("Overlay permission is not enabled"); return; }
        Intent intent = new Intent(getContext(), TimerOverlayService.class);
        intent.setAction(TimerOverlayService.ACTION_UPDATE);
        intent.putExtra(TimerOverlayService.EXTRA_ENDS_AT, call.getLong("endsAt", 0L));
        intent.putExtra(TimerOverlayService.EXTRA_IS_RUNNING, call.getBoolean("isRunning", false));
        intent.putExtra(TimerOverlayService.EXTRA_LABEL, call.getString("label", "Focus"));
        intent.putExtra("remainingMs", call.getLong("remainingMs", 0L));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(intent);
        else getContext().startService(intent);
        call.resolve();
    }

    @PluginMethod public void stop(PluginCall call) {
        Intent intent = new Intent(getContext(), TimerOverlayService.class);
        intent.setAction(TimerOverlayService.ACTION_STOP);
        getContext().startService(intent);
        call.resolve();
    }

    @Override protected void handleOnDestroy() {
        try { getContext().unregisterReceiver(actionReceiver); } catch (Exception ignored) {}
        super.handleOnDestroy();
    }
}
