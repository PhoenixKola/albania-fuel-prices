package com.phoenixkola.karburantisot.fuelwidget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import com.phoenixkola.karburantisot.R;

public final class FuelWidgetProvider extends AppWidgetProvider {
  static final String CACHE = "fuel_widget_snapshot_v1";
  private static final long STALE_MS = 3L * 86400000L;

  @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    SharedPreferences cache = context.getSharedPreferences(CACHE, Context.MODE_PRIVATE);
    boolean sq = cache.getBoolean("sq", false);
    String label = cache.getString("label", "");
    long date = cache.getLong("epoch", 0);
    long age = System.currentTimeMillis() - date;
    boolean configured = !label.isEmpty();
    boolean available = configured && date > 0 && age >= 0;
    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.fuel_widget);
    views.setTextViewText(R.id.fuel_widget_title, configured ? label : "Karburanti Sot");
    views.setTextViewText(R.id.fuel_widget_price, configured ? cache.getString("price", "") :
      (sq ? "Hap aplikacionin" : "Open the app"));
    String meta = configured ? cache.getString("meta", "") : (sq ? "Zgjidh tregun dhe karburantin" : "Choose a market and fuel");
    if (available && age > STALE_MS) meta = (sq ? "Lexim i mëparshëm · " : "Older reading · ") + meta;
    views.setTextViewText(R.id.fuel_widget_meta, meta);
    Intent intent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    if (intent != null) {
      PendingIntent launch = PendingIntent.getActivity(context, 6301, intent,
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      views.setOnClickPendingIntent(R.id.fuel_widget_root, launch);
    }
    for (int id : ids) manager.updateAppWidget(id, views);
  }

  static void refresh(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    int[] ids = manager.getAppWidgetIds(new ComponentName(context, FuelWidgetProvider.class));
    new FuelWidgetProvider().onUpdate(context, manager, ids);
  }
}
