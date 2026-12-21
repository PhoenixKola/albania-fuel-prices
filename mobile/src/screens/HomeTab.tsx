import { useFuelWidget } from "../hooks/useFuelWidget";
import { verifiedReference, referenceShare } from "../../../shared/priceShare";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  findNodeHandle,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { NavigationProp, ParamListBase, useNavigation, useScrollToTop } from "@react-navigation/native";

import { useApp } from "../context/AppContext";
import { isTwoColumnHome, makeHomeStyles } from "./HomeTab.styles";
import { formatShortDate, toneOf, useHomeMarket } from "../hooks/useHomeMarket";

import CountrySearchModal from "../components/country/CountrySearchModal";
import FavoritesQuickSheet from "../components/country/FavoritesQuickSheet";
import ErrorCard from "../components/feedback/ErrorCard";
import AnimatedPressable from "../components/ui/AnimatedPressable";
import FuelDeck from "../components/home/FuelDeck";
import HomeActions, { type HomeAction } from "../components/home/HomeActions";
import SavedMarketsRail from "../components/home/SavedMarketsRail";
import MarketPulse from "../components/home/MarketPulse";
import OfficialModule from "../components/home/OfficialModule";
import { useOfficial } from "../hooks/useOfficial";
import { marketOfficial, OFFICIAL_MARKETS } from "../utils/official";
import { isUnverifiedMarket } from "../utils/ranking";
import PriceAlertSheet from "../components/home/PriceAlertSheet";
import { homePalette, isCompactHome } from "../components/home/homePalette";
import StationScene, { SignFrame, stationGeometry } from "../components/home/livingRoad/StationScene";
import JourneyCard from "../components/home/livingRoad/JourneyCard";
import { journeyProgress } from "../utils/roadPath";

import { ADS_ENABLED } from "../constants/ads";
import { fuelLabel } from "../utils/fuel";
import { isRegionalFuel, regionalExpired } from "../utils/regionalFuel";
import { getFlagForCountry } from "../utils/countryFlag";

const FLAT = 0.0005;
/** How long a lapsed regional notice may still seed the trip estimate, in days after its last stated date (same as web). */
const LAST_KNOWN_DAYS: Record<string, number> = { Albania: 90, Kosovo: 3 };
let homeOpeningPlayedThisSession = false;

export default function HomeTab() {
  const ctx = useApp();
  const { t, theme } = ctx;
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const s = useMemo(() => makeHomeStyles(theme), [theme]);
  const p = useMemo(() => homePalette(theme), [theme]);
  const market = useHomeMarket();
  const widget = useFuelWidget(ctx.data, ctx.lang);

  const [quickSheetOpen, setQuickSheetOpen] = useState(false);
  const [countryModalOpen, setCountryModalOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [introRun, setIntroRun] = useState(() => {
    const play = !homeOpeningPlayedThisSession;
    homeOpeningPlayedThisSession = true;
    return play ? 1 : 0;
  });
  const [tripKm, setTripKm] = useState(50);
  const [tripConsumption, setTripConsumption] = useState(7);
  const [carEngaged, setCarEngaged] = useState(false);
  const [columnWidth, setColumnWidth] = useState(0);
  const [journeySeen, setJourneySeen] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const journeyRef = useRef<View>(null);
  const journeyY = useRef<number | null>(null);
  const viewportH = useRef(0);
  const opening = useRef(new Animated.Value(introRun > 0 && !theme.motion.reduced && !theme.m.isLargeText ? 0 : 1)).current;

  useEffect(() => {
    opening.stopAnimation();
    if (introRun === 0 || theme.motion.reduced || theme.m.isLargeText) {
      opening.setValue(1);
      return;
    }
    Animated.timing(opening, {
      toValue: 1,
      duration: 1760,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [introRun, opening, theme.m.isLargeText, theme.motion.reduced]);

  const twoColumn = isTwoColumnHome(theme);
  const compact = isCompactHome(theme);
  const sceneTheme = theme.name === "light" ? "day" : "dusk";
  const bandWidth = twoColumn ? columnWidth : columnWidth + theme.m.gutter * 2;
  const signWidth = twoColumn ? columnWidth - 32 : columnWidth;
  const frame = columnWidth > 0 ? stationGeometry({ bandWidth, signWidth, compact }).frame : 0;

  const onColumnLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    setColumnWidth((prev) => (prev === w ? prev : w));
  }, []);

  const checkJourneyVisible = useCallback((scrollY: number) => {
    const y = journeyY.current;
    if (y == null || viewportH.current === 0) return;
    if (scrollY + viewportH.current > y + 120) setJourneySeen(true);
  }, []);

  const measureJourney = useCallback(() => {
    // Present at runtime since RN 0.67; missing from the bundled typings.
    const inner = (scrollRef.current as unknown as { getInnerViewRef?: () => View | null } | null)?.getInnerViewRef?.();
    if (!inner || !journeyRef.current) return;
    journeyRef.current.measureLayout(inner, (_x, y) => {
      journeyY.current = y;
      checkJourneyVisible(0);
    });
  }, [checkJourneyVisible]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      viewportH.current = e.nativeEvent.layoutMeasurement.height;
      checkJourneyVisible(e.nativeEvent.contentOffset.y);
    },
    [checkJourneyVisible],
  );

  const updateKm = useCallback((km: number) => {
    setTripKm(km);
    setCarEngaged(true);
  }, []);
  const updateConsumption = useCallback((v: number) => {
    setTripConsumption(v);
    setCarEngaged(true);
  }, []);

  const planTrip = useCallback(() => {
    setCarEngaged(true);
    setJourneySeen(true);
    const y = journeyY.current;
    if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: !theme.motion.reduced });
    const node = journeyRef.current ? findNodeHandle(journeyRef.current) : null;
    if (node) setTimeout(() => AccessibilityInfo.setAccessibilityFocus(node), 450);
  }, [theme.motion.reduced]);

  const fuelName = fuelLabel(ctx.fuelType, t);
  const flag = useMemo(() => getFlagForCountry(ctx.country), [ctx.country]);
  const isFavorite = ctx.favorites.includes(ctx.country);
  const alertRule = ctx.priceAlerts.getRule(ctx.country, ctx.fuelType) ?? null;
  const { signal, current } = market;
  const officialMarket = OFFICIAL_MARKETS[ctx.country] ?? null;
  const ownSource = ctx.data?.countries.find((row) => row.country === ctx.country)?.source ?? null;
  const region = ctx.selected?.regional_notice;
  const expired = regionalExpired(ctx.selected);
  const regionFuels = [
    [t.diesel, region?.prices.diesel], [t.gasoline95, region?.prices.gasoline95], [t.lpg, region?.prices.lpg],
    [t.regionPetrol, region?.prices.gasoline], [t.regionGas, region?.prices.gas],
  ] as const;
  const officialFile = useOfficial(officialMarket != null, ctx.refreshToken);
  const noticeDate = region ? ctx.selected?.source_as_of ?? null : null;
  const officialView = useMemo(() => (officialMarket ? marketOfficial(officialMarket, new Date(), officialFile, noticeDate) : null), [officialMarket, officialFile, noticeDate]);

  const diff = useMemo(() => {
    if (signal.diffEur == null) return null;
    if (Math.abs(signal.diffEur) < FLAT) return { text: t.atEuropeAverage, tone: "neutral" as const };
    const amount = market.fmt(Math.abs(signal.diffEur));
    return signal.diffEur > 0
      ? { text: t.aboveEuropeBy(amount), tone: "bad" as const }
      : { text: t.belowEuropeBy(amount), tone: "good" as const };
  }, [signal.diffEur, market, t]);

  const week = useMemo(() => {
    if (signal.deltaEur == null) return null;
    if (Math.abs(signal.deltaEur) < FLAT) return { text: t.weekFlat, tone: "neutral" as const };
    return { text: t.weekChange(market.fmtSigned(signal.deltaEur)), tone: toneOf(signal.deltaEur) };
  }, [signal.deltaEur, market, t]);

  const regionAmount = region?.prices[ctx.fuelType];
  const shareReading = ctx.data && !isRegionalFuel(ctx.selected) ? verifiedReference(ctx.data, ctx.country, ctx.fuelType) : null;
  const sharePrice = async () => {
    const path = ctx.country === "Albania"
      ? (ctx.lang === "sq" ? "/sq/cmimet-e-karburanteve-ne-shqiperi" : "/fuel-prices/albania")
      : ctx.country === "Kosovo" ? "/fuel-prices/kosovo" : "/";
    const message = region && regionAmount !== undefined && !expired ? [
      `${t.countryName(ctx.country)} · ${fuelName} · ${region.tier === "reported-ceiling" ? t.regionReported : t.regionNotice}`,
      `${regionAmount} ${region.currency}/L · ${ctx.selected?.source_as_of} · ${ownSource ?? ""}`,
      `https://karburantisot.com${path}`,
    ].join("\n") : shareReading ? referenceShare(shareReading, ctx.country, fuelName, ctx.lang, path) : null;
    if (!message) return;
    try {
      await Share.share({ message });
    } catch {}
  };

  const compareThis = useCallback(() => {
    if (!ctx.compareCountries.includes(ctx.country)) {
      if (ctx.compareCountries.length >= ctx.maxCompare) ctx.showToast(t.compareLimitHint(ctx.maxCompare));
      else ctx.addCompare(ctx.country);
    }
    navigation.navigate("Compare");
  }, [ctx, navigation, t]);

  const actions: HomeAction[] = [
    {
      key: "alert",
      icon: alertRule ? "notifications" : "notifications-outline",
      label: alertRule
        ? (alertRule.direction === "below" ? t.alertBelowShort : t.alertAboveShort)(`€${alertRule.targetEur.toFixed(3)}`)
        : t.alertAction,
      a11yLabel: alertRule
        ? `${t.priceAlert}: ${(alertRule.direction === "below" ? t.alertBelowShort : t.alertAboveShort)(`€${alertRule.targetEur.toFixed(3)}`)}`
        : t.priceAlert,
      active: !!alertRule,
      disabled: current == null && !alertRule,
      onPress: () => setAlertOpen(true),
    },
    { key: "share", icon: "share-outline", label: t.shareAction, a11yLabel: t.shareAction, disabled: !shareReading && (regionAmount === undefined || expired), onPress: sharePrice },
    { key: "compare", icon: "git-compare-outline", label: t.compareAction, a11yLabel: t.compareMarketA11y(t.countryName(ctx.country)), onPress: compareThis },
    ...(widget.available ? [{
      key: "widget", icon: "apps-outline" as const,
      label: ctx.lang === "sq" ? "Miniaplikacioni" : "Home widget",
      a11yLabel: ctx.lang === "sq" ? "Zgjidh tregun dhe karburantin për miniaplikacionin" : "Select this market and fuel for the home widget",
      onPress: () => { void widget.select(ctx.country, ctx.fuelType).then(saved => {
        if (saved) ctx.showToast(ctx.lang === "sq" ? "Zgjedhja për miniaplikacionin u ruajt." : "Home widget selection saved.");
      }); },
    }] : []),
  ];

  const rewardChip = !ADS_ENABLED ? null : ctx.reward.unlocked ? (
    <View style={s.rewardChip} accessible accessibilityLabel={t.extrasActive(ctx.reward.minutesLeft)}>
      <Ionicons name="checkmark-circle" size={15} color={p.accent} />
      <Text style={s.rewardText} numberOfLines={theme.m.isLargeText ? undefined : 1}>{t.extrasActive(ctx.reward.minutesLeft)}</Text>
    </View>
  ) : ctx.canAskReward ? (
    <AnimatedPressable onPress={() => ctx.openRewardModal()} contentStyle={s.rewardChip} reduceMotion={theme.motion.reduced} accessibilityLabel={t.unlockExtras}>
      <Ionicons name="gift-outline" size={15} color={p.accent} />
      <Text style={s.rewardText} numberOfLines={theme.m.isLargeText ? undefined : 1}>{t.unlockExtras}</Text>
    </AnimatedPressable>
  ) : null;

  const deckEl = (
    <FuelDeck
      theme={theme}
      t={t}
      sign
      country={ctx.country}
      flag={flag}
      isFavorite={isFavorite}
      fuelType={ctx.fuelType}
      prices={market.prices}
      format={market.fmt}
      raisedDigit={market.mode === "eur"}
      diff={diff}
      week={week}
      note={market.localRequestedButMissing ? t.localRateUnavailable : null}
      freshness={market.freshness}
      refreshFailed={market.refreshFailed}
      refreshing={ctx.refreshing}
      introRun={introRun}
      onRetry={ctx.refreshAll}
      onOpenCountry={() => setQuickSheetOpen(true)}
      onToggleFavorite={() => ctx.toggleFavorite(ctx.country)}
      onSelectFuel={ctx.setFuelType}
    />
  );

  const deck = ctx.data || ctx.loading ? (
    columnWidth > 0 ? (
      <View>
        <View style={twoColumn ? s.bandTablet : s.bandPhone}>
          <StationScene
            theme={theme}
            sceneTheme={sceneTheme}
            bandWidth={bandWidth}
            signWidth={signWidth}
            compact={compact}
            fuelType={ctx.fuelType}
            carProgress={carEngaged ? journeyProgress(tripKm) : 0}
            opening={introRun > 0}
            planLabel={t.tripPlan}
            planA11y={t.tripPlanA11y}
            onPlan={planTrip}
          />
        </View>
        <View style={twoColumn ? s.signTablet : null}>
          <SignFrame frame={frame}>{deckEl}</SignFrame>
        </View>
        {region ? <View style={s.sourceNote}>
          <Text style={s.sourceText}>{region.tier === "reported-ceiling" ? t.regionReported : t.regionNotice} · {formatShortDate(ctx.selected?.source_as_of, t)}{region.through && region.through !== ctx.selected?.source_as_of ? ` – ${formatShortDate(region.through, t)}` : ""}</Text>
          <Text style={s.sourceText}>{regionFuels.flatMap(([label, value]) => value === undefined ? [] : [`${label} ${new Intl.NumberFormat(ctx.lang === "sq" ? "sq-AL" : "en-GB", { maximumFractionDigits: 3 }).format(value)} ${region.currency}/L`]).join(" · ")}</Text>
        </View> : null}
      </View>
    ) : null
  ) : (
    <ErrorCard theme={theme} title={t.couldntLoad} message={t.dataUnavailable} cta={t.tryAgain} onPress={ctx.refreshAll} />
  );

  const lastKnownThrough = region?.through ?? ctx.selected?.source_as_of ?? null;
  const lastKnownTrip = expired && !!lastKnownThrough && (Date.now() - Date.parse(`${lastKnownThrough}T23:59:59`)) / 86_400_000 <= (LAST_KNOWN_DAYS[ctx.country] ?? 0);
  const journey = ctx.data && columnWidth > 0 ? (
    <JourneyCard
      ref={journeyRef}
      theme={theme}
      t={t}
      sceneTheme={sceneTheme}
      width={columnWidth}
      country={ctx.country}
      fuelType={ctx.fuelType}
      prices={expired && !lastKnownTrip ? { diesel: null, gasoline95: null, lpg: null } : market.prices}
      hasData={!!ctx.data}
      regionalBasis={isRegionalFuel(ctx.selected)}
      lastKnown={lastKnownTrip}
      dateText={lastKnownTrip ? formatShortDate(lastKnownThrough, t) : market.freshness.kind === "fresh" || market.freshness.kind === "offline" ? market.freshness.asOf : null}
      format={market.fmt}
      mode={market.mode}
      currency={market.currency}
      fxRates={ctx.fxRates}
      km={tripKm}
      consumption={tripConsumption}
      visible={journeySeen}
      onKm={updateKm}
      onConsumption={updateConsumption}
      onSelectFuel={ctx.setFuelType}
      onLayout={measureJourney}
    />
  ) : null;

  const primary = (
    <View style={s.column} onLayout={onColumnLayout}>
      {deck}
      {ctx.data ? (
        <Animated.View style={{
          opacity: opening.interpolate({ inputRange: [0, 0.68, 0.84], outputRange: [0, 0, 1], extrapolate: "clamp" }),
          transform: [{ translateX: opening.interpolate({ inputRange: [0.68, 0.86], outputRange: [-10, 0], extrapolate: "clamp" }) }],
        }}>
          <HomeActions theme={theme} actions={actions} />
        </Animated.View>
      ) : null}
      {journey}
    </View>
  );

  const secondary = ctx.data ? (
    <View style={s.column}>
      <Animated.View style={{
        opacity: opening.interpolate({ inputRange: [0, 0.74, 0.88], outputRange: [0, 0, 1], extrapolate: "clamp" }),
        transform: [{ translateX: opening.interpolate({ inputRange: [0.74, 0.9], outputRange: [14, 0], extrapolate: "clamp" }) }],
      }}>
        <SavedMarketsRail
          theme={theme}
          t={t}
          markets={market.saved}
          current={ctx.country}
          format={market.fmt}
          onSelect={ctx.setCountryTracked}
          onAdd={() => setCountryModalOpen(true)}
        />
      </Animated.View>
      <Animated.View style={{
        opacity: opening.interpolate({ inputRange: [0, 0.82, 0.96], outputRange: [0, 0, 1], extrapolate: "clamp" }),
        transform: [{ scale: opening.interpolate({ inputRange: [0.82, 0.98], outputRange: [0.985, 1], extrapolate: "clamp" }) }],
      }}>
        {!isRegionalFuel(ctx.selected) ? <MarketPulse
          theme={theme}
          t={t}
          fuelName={fuelName}
          country={ctx.country}
          series={market.series}
          weekText={week?.text ?? null}
          europe={market.europe}
          current={current}
          rank={signal.rank}
          unverified={isUnverifiedMarket(ctx.selected)}
          format={market.fmt}
        /> : null}
      </Animated.View>
      {officialView ? <OfficialModule theme={theme} t={t} view={officialView} /> : null}
      <Animated.View style={[s.sourceNote, {
        opacity: opening.interpolate({ inputRange: [0, 0.91, 1], outputRange: [0, 0, 1], extrapolate: "clamp" }),
      }]}>
        <Text style={s.sourceText}>{t.sourceIs(ownSource ?? ctx.data.source)}</Text>
        {ctx.priceAlerts.rules.length && ctx.priceAlerts.backgroundAvailable === false ? <Text style={s.sourceText}>{t.alertForegroundOnly}</Text> : null}
        {ctx.cacheSavedAtUtc ? (
          <Text style={s.sourceText}>{t.lastSyncAt(formatShortDate(ctx.cacheSavedAtUtc, t, true))}</Text>
        ) : null}
      </Animated.View>
    </View>
  ) : null;

  return (
    <View style={s.screen}>
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={100}
        onLayout={(e) => {
          viewportH.current = e.nativeEvent.layout.height;
          measureJourney();
        }}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={ctx.refreshing} onRefresh={ctx.refreshAll} tintColor={p.accent} colors={[p.accent]} />}
      >
        <Animated.View style={[s.topBar, {
          opacity: opening.interpolate({ inputRange: [0, 0.18, 0.32], outputRange: [0, 0, 1], extrapolate: "clamp" }),
          transform: [
            { translateX: opening.interpolate({ inputRange: [0.1, 0.34], outputRange: [-8, 0], extrapolate: "clamp" }) },
            { scale: opening.interpolate({ inputRange: [0, 0.32], outputRange: [0.985, 1], extrapolate: "clamp" }) },
          ],
        }]}>
          <View style={s.brand} accessible accessibilityRole="header" accessibilityLabel="Karburanti Sot">
            <View style={s.brandMark}>
              <MaterialCommunityIcons name="gas-station" size={16} color={p.moduleText} />
            </View>
            {/* Wordmark, not content: the header already exposes the full name to screen readers. */}
            <Text style={s.brandText} numberOfLines={1} maxFontSizeMultiplier={1.3}>Karburanti Sot</Text>
          </View>
          {rewardChip}
        </Animated.View>

        {__DEV__ ? (
          <Pressable
            onPress={() => setIntroRun((run) => Math.max(1, run + 1))}
            accessibilityRole="button"
            accessibilityLabel="Replay Home Intro"
            style={({ pressed }) => [s.devReplay, pressed ? s.devReplayPressed : null]}
          >
            <Ionicons name="play-back" size={13} color={p.accent} />
            <Text style={s.devReplayText}>Replay Home Intro</Text>
          </Pressable>
        ) : null}

        {twoColumn ? (
          <View style={s.columns}>
            <View style={s.columnSlot}>{primary}</View>
            <View style={s.columnSlot}>{secondary}</View>
          </View>
        ) : (
          <>
            {primary}
            {secondary}
          </>
        )}
      </ScrollView>

      <FavoritesQuickSheet
        theme={theme}
        t={t}
        open={quickSheetOpen}
        currentCountry={ctx.country}
        favorites={ctx.favorites}
        onSelect={(c) => {
          ctx.setCountryTracked(c);
          setQuickSheetOpen(false);
        }}
        onOpenFull={() => {
          setQuickSheetOpen(false);
          setCountryModalOpen(true);
        }}
        onClose={() => setQuickSheetOpen(false)}
      />

      <CountrySearchModal
        nameOf={t.countryName}
        theme={theme}
        open={countryModalOpen}
        title={t.changeCountry}
        placeholder={t.searchPlaceholder}
        closeLabel={t.close}
        selectedLabel={t.selected}
        saveLabel={t.saveMarketA11y}
        unsaveLabel={t.unsaveMarketA11y}
        countries={ctx.countries}
        value={ctx.country}
        favorites={ctx.favorites}
        onToggleFavorite={ctx.toggleFavorite}
        onClose={() => setCountryModalOpen(false)}
        onSelect={(c) => {
          ctx.setCountryTracked(c);
          setCountryModalOpen(false);
        }}
      />

      <PriceAlertSheet
        theme={theme}
        t={t}
        open={alertOpen}
        subtitle={`${t.countryName(ctx.country)} · ${fuelName}`}
        currentEur={current}
        rule={alertRule}
        note={isRegionalFuel(ctx.selected) ? t.alertRegionalNote : null}
        onSave={async (direction, target) => {
          try {
            const result = await ctx.priceAlerts.upsertRule(ctx.country, ctx.fuelType, direction, target);
            if (result === "permission") { ctx.showToast(t.alertPermissionDenied, 3200); return false; }
            setAlertOpen(false);
            ctx.showToast(result === "foreground" ? t.alertForegroundOnly : t.alertSavedTitle, 3200);
            return true;
          } catch { ctx.showToast(t.alertSaveFailed, 3200); return false; }
        }}
        onRemove={() => {
          if (!alertRule) return;
          void ctx.priceAlerts.removeRule(alertRule.id).then(() => setAlertOpen(false)).catch(() => ctx.showToast(t.alertSaveFailed, 3200));
        }}
        onClose={() => setAlertOpen(false)}
      />
    </View>
  );
}
