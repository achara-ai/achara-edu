package app.lovable.e078637aa891480395552411d46249c5;

import com.getcapacitor.BridgeActivity;
import app.lovable.e078637aa891480395552411d46249c5.timer.TimerOverlayPlugin;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(TimerOverlayPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
