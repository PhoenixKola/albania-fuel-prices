import StationPricePilot from "../components/stations/StationPricePilot";
import React, { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Keyboard, Linking, RefreshControl, ScrollView, Text, TextInput, View, type ListRenderItem } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";

import { FREE_MAX_RADIUS_M, STATION_RADII_M, useApp } from "../context/AppContext";
import type { Station } from "../hooks/useNearbyStations";
import { useStationFavorites } from "../hooks/useStationFavorites";
import ScreenTitle from "../components/ui/ScreenTitle";
import AnimatedPressable from "../components/ui/AnimatedPressable";
import NextStopCard from "../components/stations/NextStopCard";
import StationRow from "../components/stations/StationRow";
import StationFiltersSheet from "../components/stations/StationFiltersSheet";
import { StationsSkeleton, StationsState } from "../components/stations/StationsStates";
import { makeStationStyles, stationsPalette } from "../components/stations/stations.styles";
import { formatStamp, searchKey, stationTitle } from "../components/stations/stationFormat";
import { openMaps } from "../utils/maps";
import { STATION_CITIES } from "../data/stationCities";
import { PLACE_SOURCE, PLACE_SOURCE_URL, searchAlbaniaPlaces } from "../data/placeSearch";
import { permissionStep } from "../utils/locationAcquisition";
import { isTwoPaneStations, makeStationsTabStyles } from "./StationsTab.styles";

type Phase = "checking" | "permission" | "blocked" | "locating" | "locationError" | "loading" | "loadError" | "empty" | "ready";

export default function StationsTab() {
  const ctx = useApp();
  const { theme, t, lang, loc, nearby, reward } = ctx;
  const s = useMemo(() => makeStationStyles(theme), [theme]);
  const p = useMemo(() => stationsPalette(theme), [theme]);
  const layout = useMemo(() => makeStationsTabStyles(theme), [theme]);
  const reduce = theme.motion.reduced;
  const twoPane = isTwoPaneStations(theme);
  const { favoriteSet, toggleFavorite } = useStationFavorites();

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [openOnly, setOpenOnly] = useState(false);
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [placeQuery, setPlaceQuery] = useState("");
  const [placePickerOpen, setPlacePickerOpen] = useState(false);
  const placeResults = useMemo(() => searchAlbaniaPlaces(placeQuery), [placeQuery]);

  // Listed hours are evaluated against the clock, so re-derive them whenever the tab is shown.
  const recheckHours = nearby.recheckHours;
  useFocusEffect(useCallback(() => recheckHours(), [recheckHours]));
  const activateLocation = loc.activate;
  const deactivateLocation = loc.deactivate;
  useFocusEffect(useCallback(() => { activateLocation(); return deactivateLocation; }, [activateLocation, deactivateLocation]));

  const km = Math.round(ctx.radiusM / 1000);
  const needle = searchKey(deferredQuery.trim());
  const isFiltering = !!needle || openOnly || favoriteOnly;
  const activeFilterCount = (openOnly ? 1 : 0) + (favoriteOnly ? 1 : 0);

  const filtered = useMemo(
    () =>
      nearby.stations.filter((st) => {
        if (openOnly && !(st.isOpen24Hours || st.isOpenNow === true)) return false;
        if (favoriteOnly && !favoriteSet.has(st.id)) return false;
        if (needle && !searchKey(`${st.name} ${st.brand ?? ""}`).includes(needle)) return false;
        return true;
      }),
    [nearby.stations, openOnly, favoriteOnly, favoriteSet, needle]
  );
  const nextStop = filtered[0] ?? null;
  const feed = useMemo(() => filtered.slice(1), [filtered]);

  // Stable handlers keep memoised rows from re-rendering on unrelated context changes (toasts, ads).
  const latest = useRef({ markMapsOpened: ctx.markMapsOpened, showToast: ctx.showToast, t });
  latest.current = { markMapsOpened: ctx.markMapsOpened, showToast: ctx.showToast, t };
  const onDirections = useCallback((st: Station) => {
    void openMaps(st.lat, st.lon, stationTitle(st, latest.current.t)).then(opened => {
      if (opened) latest.current.markMapsOpened();
      else latest.current.showToast(latest.current.t.linkUnavailable);
    });
  }, []);

  const isLocked = useCallback((radiusM: number) => radiusM > FREE_MAX_RADIUS_M && !reward.unlocked, [reward.unlocked]);
  const selectRadius = (radiusM: number) => {
    if (isLocked(radiusM)) {
      setFiltersOpen(false);
      ctx.openRewardModal(() => ctx.setRadiusM(radiusM));
      return;
    }
    ctx.setRadiusM(radiusM);
  };

  const clearFilters = () => {
    setQuery("");
    setOpenOnly(false);
    setFavoriteOnly(false);
  };

  const busy = nearby.loading || loc.loading;
  const refreshStations = useCallback(async () => {
    if (!loc.coords) { if (loc.permission === "granted") await loc.locate(); return; }
    // Retrying data must never make the driver wait for another GPS fix.
    await nearby.refresh();
  }, [loc.coords, loc.permission, loc.locate, nearby.refresh]);

  const onPull = useCallback(() => {
    setPulling(true);
    refreshStations().finally(() => setPulling(false));
  }, [refreshStations]);

  const hasStations = nearby.stations.length > 0;
  let phase: Phase;
  if (!loc.checked && !loc.coords) phase = "checking";
  else if (loc.mode !== "city" && loc.permission !== "granted") phase = permissionStep(loc.permission, loc.canAskAgain) === "settings" ? "blocked" : "permission";
  else if (!loc.coords) phase = loc.loading || !loc.issue ? "locating" : "locationError";
  else if (hasStations) phase = "ready";
  else if (nearby.loading) phase = "loading";
  else if (nearby.error) phase = "loadError";
  else phase = nearby.cacheSavedAtUtc ? "empty" : "loading";

  const nextRadius = STATION_RADII_M.find((r) => r > ctx.radiusM) ?? null;
  const stamp = formatStamp(nearby.cacheSavedAtUtc, t);
  const refreshFailed = !!nearby.error && nearby.fromCache;

  // Home sections

  const refreshAction =
    loc.coords ? (
      <AnimatedPressable
        onPress={refreshStations}
        disabled={busy}
        contentStyle={layout.headerAction}
        reduceMotion={reduce}
        accessibilityLabel={t.refresh}
        accessibilityState={{ busy }}
      >
        {busy ? <ActivityIndicator color={p.accent} /> : <Ionicons name="refresh" size={20} color={p.ink} />}
      </AnimatedPressable>
    ) : null;

  const locationContext = loc.mode === "city" && loc.city ? (
    <View style={s.centerCard} accessibilityLiveRegion="polite">
      <View style={s.centerIcon}><Ionicons name="map-outline" size={20} color={p.accent} /></View>
      <View style={s.statusCopy}><Text style={s.statusTitle}>{t.stationsAroundCity(loc.city[lang])}</Text><Text style={s.statusMeta}>{loc.issue ? t.locationUsingPrevious : t.cityCenterDistanceNote}</Text></View>
      {loc.permission === "granted" ? <AnimatedPressable onPress={loc.locate} contentStyle={s.centerAction} reduceMotion={reduce} accessibilityLabel={t.updateMyLocation}><Ionicons name="locate-outline" size={18} color={p.accent} /><Text style={s.centerActionText}>{t.updateMyLocation}</Text></AnimatedPressable> : null}
    </View>
  ) : loc.coords && (loc.mode === "lastKnown" || loc.issue) ? (
    <View style={s.centerCard}><Ionicons name="time-outline" size={20} color={p.accent} /><Text style={s.centerHint}>{loc.issue ? t.locationUsingPrevious : t.recentPositionNote}</Text><AnimatedPressable onPress={loc.locate} contentStyle={s.centerAction} reduceMotion={reduce} accessibilityLabel={t.updateMyLocation}><Text style={s.centerActionText}>{t.updateMyLocation}</Text></AnimatedPressable></View>
  ) : null;

  const statusLine =
    phase === "ready" ? (
      <>
      {refreshFailed ? (
        <View style={s.statusCard} accessibilityLiveRegion="polite">
          <View style={s.statusIcon}>
            <Ionicons name="cloud-offline-outline" size={20} color={p.warn} />
          </View>
          <View style={s.statusCopy}>
            <Text style={s.statusTitle}>{t.showingCached}</Text>
            <Text style={s.statusPrimary}>{t.stationsWithin(nearby.totalCount, km)}</Text>
            <Text style={s.statusMeta}>
              {[stamp ? t.stationsSavedList(stamp) : null, nearby.error === "timeout" ? t.stationsTimeoutCached : t.refreshFailed]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          <AnimatedPressable
            onPress={refreshStations}
            disabled={busy}
            contentStyle={s.retryButton}
            haptic={false}
            reduceMotion={reduce}
            accessibilityLabel={t.tryAgain}
            accessibilityState={{ busy }}
          >
            {busy ? <ActivityIndicator size="small" color={p.accent} /> : <Ionicons name="refresh" size={17} color={p.accent} />}
            <Text style={s.retryText}>{t.tryAgain}</Text>
          </AnimatedPressable>
        </View>
      ) : (
        <View style={s.statusRow} accessibilityLiveRegion="polite">
          <View style={s.statusReadyIcon}><Ionicons name="checkmark" size={13} color={p.onAccent} /></View>
          <Text style={s.statusText}>
            {[t.stationsWithin(nearby.totalCount, km), stamp ? t.stationsUpdatedAt(stamp) : null].filter(Boolean).join(" · ")}
          </Text>
        </View>
      )}
      </>
    ) : null;
  const controls =
    phase === "ready" ? (
      <View style={{ gap: 10 }}>
        <View style={s.controls}>
          <View style={s.search}>
            <Ionicons name="search" size={19} color={p.inkSoft} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.stationSearchPlaceholder}
              placeholderTextColor={p.inkSoft}
              style={s.searchInput}
              accessibilityLabel={t.searchStations}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="never"
            />
            {query ? (
              <AnimatedPressable onPress={() => setQuery("")} contentStyle={s.clearSearch} haptic={false} reduceMotion={reduce} accessibilityLabel={t.clearFilters}>
                <Ionicons name="close-circle" size={21} color={p.inkSoft} />
              </AnimatedPressable>
            ) : null}
          </View>
          <AnimatedPressable
            onPress={() => setFiltersOpen(true)}
            contentStyle={[s.filterButton, activeFilterCount ? s.filterButtonActive : null]}
            reduceMotion={reduce}
            accessibilityLabel={t.filtersA11y(activeFilterCount)}
          >
            <Ionicons name="options-outline" size={19} color={activeFilterCount ? p.accent : p.ink} />
            <Text style={s.filterText}>{t.filters}</Text>
            {activeFilterCount ? (
              <View style={s.badge}>
                <Text style={s.badgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </AnimatedPressable>
        </View>
        {activeFilterCount ? (
          <View style={s.activeFilters}>
            {openOnly ? activeChip("open", t.stationsNearbyOpenNow, () => setOpenOnly(false)) : null}
            {favoriteOnly ? activeChip("favorites", t.favoriteOnly, () => setFavoriteOnly(false)) : null}
          </View>
        ) : null}
      </View>
    ) : null;

  const showCities = ["permission", "blocked", "locating", "locationError", "loadError", "empty"].includes(phase) || placePickerOpen;
  const cityPicker = showCities ? (
    <View style={s.cityCard}>
      <View style={s.cityHeading}><Ionicons name="map-outline" size={19} color={p.accent} /><Text style={s.cityTitle} accessibilityRole="header">{t.browseCityTitle}</Text></View>
      <Text style={s.cityHint}>{t.browseCityHint}</Text>
      <View style={s.placeSearch}><Ionicons name="search-outline" size={18} color={p.inkSoft} /><TextInput value={placeQuery} onChangeText={setPlaceQuery} style={s.placeInput} placeholder={t.searchTownPlaceholder} placeholderTextColor={p.inkSoft} accessibilityLabel={t.searchTownPlaceholder} autoCorrect={false} returnKeyType="search" /></View>
      {placeQuery.trim().length >= 2 ? (
        <View style={s.placeResults}>
          {placeResults.length ? placeResults.map((place) => <AnimatedPressable key={place.id} onPress={() => { loc.selectCity(place); setPlacePickerOpen(false); setPlaceQuery(""); Keyboard.dismiss(); }} contentStyle={s.placeResult} reduceMotion={reduce} accessibilityLabel={`${place[lang]}, ${place.region}`}><Ionicons name="location-outline" size={17} color={p.accent} /><View style={s.placeResultCopy}><Text style={s.placeResultName}>{place[lang]}</Text>{place.region ? <Text style={s.placeResultRegion}>{place.region}</Text> : null}</View><Ionicons name="arrow-forward" size={16} color={p.inkSoft} /></AnimatedPressable>) : <Text style={s.cityHint}>{t.noTownsFound}</Text>}
        </View>
      ) : <View style={s.cityGrid}>{STATION_CITIES.map((city) => (
        <AnimatedPressable key={city.id} onPress={() => { loc.selectCity(city); setPlacePickerOpen(false); Keyboard.dismiss(); }} contentStyle={[s.cityChip, loc.city?.id === city.id ? s.cityChipActive : null]} reduceMotion={reduce} accessibilityLabel={city[lang]} accessibilityState={{ selected: loc.city?.id === city.id }}>
          <Text style={[s.cityChipText, loc.city?.id === city.id ? s.cityChipTextActive : null]}>{city[lang]}</Text>
        </AnimatedPressable>
      ))}</View>}
      <Text style={s.placeAttribution} onPress={() => Linking.openURL(PLACE_SOURCE_URL).catch(() => {})} accessibilityRole="link">{t.placeSource(PLACE_SOURCE)}</Text>
    </View>
  ) : null;
  const choosePlaceAction = loc.coords && !showCities ? <AnimatedPressable onPress={() => setPlacePickerOpen(true)} contentStyle={s.centerAction} reduceMotion={reduce} accessibilityLabel={t.chooseTown}><Ionicons name="map-outline" size={17} color={p.accent} /><Text style={s.centerActionText}>{t.chooseTown}</Text></AnimatedPressable> : null;

  const stage = (() => {
    switch (phase) {
      case "checking":
        return <StationsSkeleton s={s} label={t.loading} />;
      case "locating":
        return <StationsState s={s} p={p} reduceMotion={reduce} icon="locate-outline" loading title={t.stationsNearbyGettingLocation} body={t.browseCityHint} />;
      case "loading":
        return <StationsState s={s} p={p} reduceMotion={reduce} icon="map-outline" loading title={t.stationsLookingWithin(km)} body={nearby.source === "global" ? t.stationsGlobalLookupHint : t.stationsLookupHint} />;
      case "permission":
        return (
          <StationsState
            s={s}
            p={p}
            reduceMotion={reduce}
            icon="navigate-outline"
            title={t.locationPrimerTitle}
            body={t.locationPrimerBody}
            primary={{ label: t.allowLocation, icon: "locate-outline", onPress: loc.request, loading: loc.loading }}
          />
        );
      case "blocked":
        return (
          <StationsState
            s={s}
            p={p}
            reduceMotion={reduce}
            icon="location-outline"
            title={t.locationPermissionDenied}
            body={t.locationPermissionDeniedHint}
            primary={{ label: t.openSettings, icon: "settings-outline", onPress: () => Linking.openSettings().catch(() => {}) }}
          />
        );
      case "locationError":
        return (
          <StationsState
            s={s}
            p={p}
            reduceMotion={reduce}
            icon="warning-outline"
            title={loc.issue === "servicesOff" ? t.locationServicesOffTitle : t.locationUnavailable}
            body={loc.issue === "servicesOff" ? t.locationServicesOffHint : t.locationUnavailableHint}
            primary={{ label: t.tryAgain, icon: "refresh", onPress: () => loc.locate(), loading: loc.loading }}
          />
        );
      case "loadError":
        return (
          <View style={s.statusCard} accessibilityLiveRegion="polite">
            <View style={s.statusIcon}>
              <Ionicons name="cloud-offline-outline" size={20} color={p.warn} />
            </View>
            <View style={s.statusCopy}>
              <Text style={s.statusTitle}>{t.stationsLoadFailedTitle}</Text>
              <Text style={s.statusMeta}>{t.stationsLoadError}</Text>
            </View>
            <AnimatedPressable
              onPress={refreshStations}
              disabled={busy}
              contentStyle={s.retryButton}
              haptic={false}
              reduceMotion={reduce}
              accessibilityLabel={t.tryAgain}
              accessibilityState={{ busy }}
            >
              {busy ? <ActivityIndicator size="small" color={p.accent} /> : <Ionicons name="refresh" size={17} color={p.accent} />}
              <Text style={s.retryText}>{t.tryAgain}</Text>
            </AnimatedPressable>
          </View>
        );
      case "empty":
        return (
          <StationsState
            s={s}
            p={p}
            reduceMotion={reduce}
            icon="map-outline"
            title={t.noStationsWithin(km)}
            body={t.stationsTryWiderRadius}
            primary={
              nextRadius
                ? {
                    label: t.searchWithinKm(nextRadius / 1000),
                    icon: isLocked(nextRadius) ? "lock-closed-outline" : "expand-outline",
                    onPress: () => selectRadius(nextRadius),
                  }
                : undefined
            }
            secondary={{ label: t.refresh, icon: "refresh", onPress: refreshStations }}
          />
        );
      case "ready":
        return nextStop ? (
          <NextStopCard
            station={nextStop}
            isMatch={isFiltering}
            favorite={favoriteSet.has(nextStop.id)}
            s={s}
            p={p}
            t={t}
            lang={lang}
            reduceMotion={reduce}
            stacked={theme.m.isXLText}
            onDirections={onDirections}
            onToggleFavorite={toggleFavorite}
          />
        ) : (
          <StationsState
            s={s}
            p={p}
            reduceMotion={reduce}
            icon="search-outline"
            title={t.noStationMatches}
            body={openOnly ? t.openNowFilterDetail : favoriteOnly ? t.favoriteFilterDetail : undefined}
            primary={{ label: t.clearFilters, icon: "close-circle-outline", onPress: clearFilters }}
          />
        );
    }
  })();

  const feedHeader =
    phase === "ready" && feed.length ? (
      <View style={s.feedHeader}>
        <Text style={s.feedKicker} accessibilityRole="header">{t.otherStations}</Text>
        {isFiltering ? (
          <Text style={s.feedCount} accessibilityLiveRegion="polite">{t.stationsMatches(filtered.length)}</Text>
        ) : null}
      </View>
    ) : null;

  const note =
    phase === "ready" ? (
      <View style={s.note}>
        <Ionicons name="information-circle-outline" size={16} color={p.inkSoft} />
        <Text style={s.noteText}>{nearby.source === "global" ? t.stationsGlobalSourceNote : t.stationsSourceNote}</Text>
      </View>
    ) : null;

  const renderItem: ListRenderItem<Station> = useCallback(
    ({ item }) => (
      <StationRow
        station={item}
        favorite={favoriteSet.has(item.id)}
        s={s}
        p={p}
        t={t}
        lang={lang}
        reduceMotion={reduce}
        compactName={!theme.m.isLargeText}
        onDirections={onDirections}
        onToggleFavorite={toggleFavorite}
      />
    ),
    [favoriteSet, s, p, t, lang, reduce, theme.m.isLargeText, onDirections, toggleFavorite]
  );
  const Separator = useCallback(() => <View style={s.separator} />, [s]);

  const refreshControl =
    loc.coords ? (
      <RefreshControl refreshing={pulling} onRefresh={onPull} tintColor={p.accent} colors={[p.accent]} />
    ) : undefined;

  const sheet = (
    <StationFiltersSheet
      theme={theme}
      t={t}
      s={s}
      p={p}
      open={filtersOpen}
      openOnly={openOnly}
      favoriteOnly={favoriteOnly}
      radiusM={ctx.radiusM}
      radii={STATION_RADII_M}
      isLocked={isLocked}
      onToggleOpenOnly={() => setOpenOnly((v) => !v)}
      onToggleFavoriteOnly={() => setFavoriteOnly((v) => !v)}
      onSelectRadius={selectRadius}
      onClear={() => {
        setOpenOnly(false);
        setFavoriteOnly(false);
      }}
      onClose={() => setFiltersOpen(false)}
    />
  );

  const list = (listHeader: React.ReactElement | null, contentStyle: object, footer: React.ReactElement | null) => (
    <FlatList
      data={phase === "ready" ? feed : []}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={listHeader}
      ListFooterComponent={footer}
      contentContainerStyle={contentStyle}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={8}
      windowSize={9}
      refreshControl={refreshControl}
    />
  );

  const pilot = process.env.EXPO_PUBLIC_FR_STATION_PILOT === "true" ? (
    <StationPricePilot center={loc.coords} radius={ctx.radiusM} lang={lang} theme={theme} favorites={favoriteSet} toggleFavorite={toggleFavorite} />
  ) : null;

  if (twoPane) {
    return (
      <View style={layout.screen}>
        <View style={layout.panes}>
          <ScrollView
            style={layout.sidePane}
            contentContainerStyle={layout.sideContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl}
          >
            <ScreenTitle theme={theme} title={t.stationsNearbyTitle} action={refreshAction} />
            {statusLine}
            {locationContext}
            {choosePlaceAction}
            {controls}
            {stage}
            {cityPicker}
            {pilot}
            {note}
          </ScrollView>
          <View style={layout.feedPane}>{list(feedHeader, layout.feedContent, null)}</View>
        </View>
        {sheet}
      </View>
    );
  }

  return (
    <View style={layout.screen}>
      {list(
        <View style={layout.header}>
          <ScreenTitle theme={theme} title={t.stationsNearbyTitle} action={refreshAction} />
          {statusLine}
          {locationContext}
          {choosePlaceAction}
          {controls}
          {stage}
          {cityPicker}
          {pilot}
          {feedHeader}
        </View>,
        layout.listContent,
        note
      )}
      {sheet}
    </View>
  );

  function activeChip(key: string, label: string, onRemove: () => void) {
    return (
      <AnimatedPressable key={key} onPress={onRemove} contentStyle={s.activeChip} reduceMotion={reduce} accessibilityLabel={t.removeFilterA11y(label)}>
        <Text style={s.activeChipText}>{label}</Text>
        <Ionicons name="close" size={17} color={p.accent} />
      </AnimatedPressable>
    );
  }
}

const keyExtractor = (item: Station) => item.id;
