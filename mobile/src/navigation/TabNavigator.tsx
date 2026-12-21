import React, { useCallback, useEffect, useRef, useState } from "react";
import * as Notifications from "expo-notifications";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { createNavigationContainerRef, NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { useApp } from "../context/AppContext";
import BottomTabBar from "../components/layout/BottomTabBar";
import RewardUnlockModal from "../components/ads/RewardUnlockModal";
import RateAppModal from "../components/feedback/RateAppModal";
import GlobalToast from "../components/ui/GlobalToast";
import AdBar from "../components/ads/AdBar";

import HomeTab from "../screens/HomeTab";
import StationsTab from "../screens/StationsTab";
import CompareTab from "../screens/CompareTab";
import RankingsTab from "../screens/RankingsTab";
import SettingsTab from "../screens/SettingsTab";

const Tab = createBottomTabNavigator();
const navigationRef = createNavigationContainerRef<Record<string, undefined>>();
const FUELS = new Set(["diesel", "gasoline95", "lpg"]);

export default function TabNavigator() {
  const ctx = useApp();
  const insets = useSafeAreaInsets();
  const [tabBarHeight, setTabBarHeight] = useState(0);
  const pendingAlert = useRef<Record<string, unknown> | null>(null);
  const handledResponse = useRef<string | null>(null);
  const { setCountry, setFuelType, countries } = ctx;

  const openAlert = useCallback((data: Record<string, unknown>) => {
    if (data.type !== "price-alert" || typeof data.country !== "string") return;
    if (!navigationRef.isReady() || !countries.length) {
      pendingAlert.current = data;
      return;
    }
    pendingAlert.current = null;
    if (countries.includes(data.country)) setCountry(data.country);
    if (typeof data.fuelType === "string" && FUELS.has(data.fuelType)) setFuelType(data.fuelType as "diesel" | "gasoline95" | "lpg");
    navigationRef.navigate("Home");
  }, [countries, setCountry, setFuelType]);

  useEffect(() => {
    const handle = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handledResponse.current === id) return;
      handledResponse.current = id;
      openAlert((response.notification.request.content.data ?? {}) as Record<string, unknown>);
    };
    // Some Android builds keep returning an old tap; only a recent one may have launched the app.
    Notifications.getLastNotificationResponseAsync()
      .then((r) => handle(r && Date.now() - r.notification.date < 10 * 60_000 ? r : null))
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, [openAlert]);

  useEffect(() => {
    if (pendingAlert.current && countries.length) openAlert(pendingAlert.current);
  }, [countries, openAlert]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ctx.theme.colors.bg }} edges={["top", "left", "right"]}>
      <StatusBar style={ctx.themeName === "dark" ? "light" : "dark"} />

      <NavigationContainer ref={navigationRef} onReady={() => { if (pendingAlert.current) openAlert(pendingAlert.current); }}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarPosition: ctx.theme.m.isTablet ? "left" : "bottom",
          }}
          tabBar={(props) => <BottomTabBar {...props} onHeight={setTabBarHeight} />}
        >
          <Tab.Screen name="Home" component={HomeTab} />
          <Tab.Screen name="Stations" component={StationsTab} />
          <Tab.Screen name="Compare" component={CompareTab} />
          <Tab.Screen name="Rankings" component={RankingsTab} />
          <Tab.Screen name="Settings" component={SettingsTab} />
        </Tab.Navigator>
      </NavigationContainer>

      {ctx.canLoadAds && ctx.theme.m.isTablet ? (
        <SafeAreaView style={{ backgroundColor: ctx.theme.colors.bg, paddingBottom: insets.bottom }} edges={["left", "right"]}>
          <View pointerEvents="none" style={{ height: 10, marginHorizontal: 16, borderTopWidth: 1, borderTopColor: ctx.theme.colors.border }} />
          <AdBar theme={ctx.theme} unitId={ctx.adUnitId} />
        </SafeAreaView>
      ) : null}

      <RewardUnlockModal
        theme={ctx.theme}
        t={ctx.t}
        open={ctx.canLoadAds && ctx.rewardModalOpen}
        minutes={30}
        loadingAd={!ctx.reward.loaded && !ctx.reward.failed}
        onClose={() => ctx.closeRewardModal(true)}
        onWatch={ctx.onRewardWatch}
        onContinue={ctx.onRewardContinue}
      />

      <RateAppModal
        theme={ctx.theme}
        t={ctx.t}
        open={ctx.rateOpen}
        onClose={() => {
          ctx.setRateOpen(false);
          ctx.rate.snooze();
        }}
        onRate={ctx.openStoreReview}
        onLater={() => {
          ctx.setRateOpen(false);
          ctx.rate.snooze();
        }}
      />

      <GlobalToast theme={ctx.theme} message={ctx.toastMessage} bottom={(ctx.theme.m.isTablet ? insets.bottom : tabBarHeight) + 14} />
    </SafeAreaView>
  );
}
