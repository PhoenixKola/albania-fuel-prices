package com.phoenixkola.karburantisot.fuelwidget;

import android.content.Context;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.uimanager.ViewManager;
import java.util.Collections;
import java.util.List;

public final class FuelWidgetPackage implements ReactPackage {
  @Override public List<NativeModule> createNativeModules(ReactApplicationContext context) {
    return Collections.singletonList(new Bridge(context));
  }
  @Override public List<ViewManager> createViewManagers(ReactApplicationContext context) {
    return Collections.emptyList();
  }

  public static final class Bridge extends ReactContextBaseJavaModule {
    Bridge(ReactApplicationContext context) { super(context); }
    @Override public String getName() { return "KarburantiFuelWidget"; }

    @ReactMethod public void writeSnapshot(String label, String price, String meta, double epoch, boolean sq, Promise promise) {
      ReactApplicationContext context = getReactApplicationContext();
      if (label.length() > 120 || price.length() > 30 || meta.length() > 160 || !Double.isFinite(epoch) ||
          epoch < 0 || epoch > System.currentTimeMillis()) {
        promise.reject("INVALID_WIDGET_SNAPSHOT", "Invalid fuel widget snapshot");
        return;
      }
      context.getSharedPreferences(FuelWidgetProvider.CACHE, Context.MODE_PRIVATE).edit()
        .putString("label", label).putString("price", price).putString("meta", meta)
        .putLong("epoch", (long) epoch).putBoolean("sq", sq).apply();
      FuelWidgetProvider.refresh(context);
      promise.resolve(null);
    }
  }
}
