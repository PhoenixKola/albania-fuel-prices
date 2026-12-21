import React, { useMemo, useState } from "react";
import { Linking, ScrollView, Share, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useScrollToTop } from "@react-navigation/native";

import { useApp } from "../context/AppContext";
import type { ThemePreference } from "../hooks/useTheme";
import type { Theme } from "../theme/theme";
import ScreenTitle from "../components/ui/ScreenTitle";
import BottomSheet from "../components/ui/BottomSheet";
import AnimatedPressable from "../components/ui/AnimatedPressable";
import { homePalette } from "../components/home/homePalette";
import { makeSettingsStyles, type SettingsStyles } from "./SettingsTab.styles";
import { PLAY_STORE_URL } from "../constants/urls";
import { formatShortDate } from "../hooks/useHomeMarket";

declare const require: (name: string) => any;
const PRIVACY_URL = "https://karburantisot.com/privacy";
const TERMS_URL = "https://karburantisot.com/terms";
type IconName = React.ComponentProps<typeof Ionicons>["name"];

async function openUrl(url: string) {
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

function appVersion() {
  try { return require("expo-constants").default?.expoConfig?.version ?? ""; } catch { return ""; }
}

function Section({ s, title, children }: { s: SettingsStyles; title: string; children: React.ReactNode }) {
  return (
    <View>
      <Text style={s.sectionTitle} accessibilityRole="header">{title}</Text>
      <View style={s.section}>{children}</View>
    </View>
  );
}

function Divider({ s }: { s: SettingsStyles }) {
  return <View style={s.divider} />;
}

function SettingsRow(props: { s: SettingsStyles; theme: Theme; icon: IconName; label: string; detail: string; value?: string; external?: boolean; onPress: () => void }) {
  const { s, theme } = props;
  const p = homePalette(theme);
  const large = theme.m.isLargeText;
  return (
    <AnimatedPressable onPress={props.onPress} contentStyle={s.row} accessibilityLabel={`${props.label}${props.value ? `, ${props.value}` : ""}`} accessibilityHint={props.detail} reduceMotion={theme.motion.reduced}>
      <View style={s.rowIcon}><Ionicons name={props.icon} size={20} color={p.accent} /></View>
      <View style={s.rowCopy}>
        <Text style={s.rowLabel}>{props.label}</Text>
        <Text style={s.rowDetail} numberOfLines={large ? undefined : 2}>{props.detail}</Text>
        {/* At large text the value moves under the label instead of being squeezed into a narrow right column. */}
        {props.value && large ? <Text style={[s.rowValue, s.rowValueStacked]}>{props.value}</Text> : null}
      </View>
      {props.value && !large ? <Text style={s.rowValue} numberOfLines={1}>{props.value}</Text> : null}
      <Ionicons name={props.external ? "open-outline" : "chevron-forward"} size={17} color={p.inkFaint} />
    </AnimatedPressable>
  );
}

function DataRow({ s, label, value }: { s: SettingsStyles; label: string; value: string }) {
  return (
    <View style={s.dataRow}>
      <Text style={s.dataLabel}>{label}</Text>
      <Text style={s.dataValue}>{value}</Text>
    </View>
  );
}

function SheetOption(props: { s: SettingsStyles; theme: Theme; label: string; detail: string; selected: boolean; disabled?: boolean; helper?: string; onPress: () => void }) {
  const { s, theme } = props;
  return (
    <AnimatedPressable
      onPress={props.onPress}
      disabled={props.disabled}
      contentStyle={[s.sheetOption, props.selected ? s.sheetSelected : null, props.disabled ? s.disabled : null]}
      accessibilityLabel={`${props.label}, ${props.detail}${props.helper ? `, ${props.helper}` : ""}`}
      accessibilityState={{ selected: props.selected, disabled: props.disabled }}
      reduceMotion={theme.motion.reduced}
    >
      <View style={s.sheetOptionCopy}>
        <Text style={s.sheetOptionLabel}>{props.label}</Text>
        <Text style={s.sheetOptionDetail}>{props.helper ?? props.detail}</Text>
      </View>
      <Ionicons name={props.selected ? "checkmark-circle" : "ellipse-outline"} size={23} color={props.selected ? theme.colors.primary : theme.colors.muted} />
    </AnimatedPressable>
  );
}

export default function SettingsTab() {
  const ctx = useApp();
  const { theme, t } = ctx;
  const s = useMemo(() => makeSettingsStyles(theme), [theme]);
  const p = useMemo(() => homePalette(theme), [theme]);
  const scrollRef = React.useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const version = useMemo(appVersion, []);
  const sourceUrl = ctx.data?.source_url ?? null;
  const dataUnavailable = !!ctx.error && !ctx.data;
  const dataStatus = dataUnavailable ? t.dataUnavailable : ctx.isFromCache ? t.cachedData : t.liveData;
  const healthColor = dataUnavailable ? theme.colors.danger : ctx.isFromCache ? p.warn : p.accent;
  const reduce = theme.motion.reduced;

  const themeOptions: Array<{ value: ThemePreference; label: string; icon: IconName }> = [
    { value: "light", label: t.themeLight, icon: "sunny-outline" },
    { value: "dark", label: t.themeDark, icon: "moon-outline" },
  ];

  const shareApp = async () => {
    try { await Share.share({ message: `${t.shareAppMessage} ${PLAY_STORE_URL}` }); } catch {}
  };
  const openExternal = async (url: string) => {
    if (!await openUrl(url)) ctx.showToast(t.linkUnavailable);
  };

  return (
    <View style={s.screen}>
      <ScrollView ref={scrollRef} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
        <ScreenTitle theme={theme} title={t.settingsTitle} />

        <View style={s.card}>
          <View style={s.headerCopy}>
            <Text style={s.cardKicker}>{t.appearance}</Text>
            <Text style={s.cardTitle}>{ctx.themePreference === "dark" ? t.themeDark : t.themeLight}</Text>
          </View>
          <View style={s.themeOptions} accessibilityRole="tablist">
            {themeOptions.map((option) => {
              const active = ctx.themePreference === option.value;
              return (
                <AnimatedPressable key={option.value} onPress={() => ctx.setThemePreference(option.value)} style={s.themeItem} contentStyle={[s.themeButton, active ? s.themeButtonActive : null]} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={option.label} reduceMotion={reduce}>
                  <Ionicons name={option.icon} size={18} color={active ? p.accent : p.inkSoft} />
                  <Text style={[s.themeText, active ? s.themeTextActive : null]}>{option.label}</Text>
                </AnimatedPressable>
              );
            })}
          </View>
        </View>

        <Section s={s} title={t.preferences}>
          <SettingsRow s={s} theme={theme} icon="language-outline" label={t.language} detail={t.chooseLanguage} value={ctx.lang === "en" ? "English" : "Shqip"} onPress={() => setLanguageOpen(true)} />
          <Divider s={s} />
          <SettingsRow s={s} theme={theme} icon="cash-outline" label={t.currency} detail={t.chooseCurrency} value={ctx.effectiveCurrencyMode === "eur" ? "EUR" : ctx.currency} onPress={() => setCurrencyOpen(true)} />
        </Section>

        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={s.healthRow}>
              <View style={[s.healthDot, { backgroundColor: healthColor }]} />
              <View style={s.headerCopy}>
                <Text style={s.cardKicker}>{t.dataHealth}</Text>
                <Text style={s.dataStatus}>{dataStatus}</Text>
              </View>
            </View>
            <AnimatedPressable onPress={ctx.refreshAll} disabled={ctx.refreshing} contentStyle={s.refreshButton} accessibilityLabel={t.refresh} accessibilityState={{ disabled: ctx.refreshing }} reduceMotion={reduce}>
              <Ionicons name="refresh" size={19} color={p.accent} />
            </AnimatedPressable>
          </View>
          <View style={s.dataRows}>
            <DataRow s={s} label={t.source} value={ctx.data?.source ?? "—"} />
            <DataRow s={s} label={t.lastUpdated} value={ctx.data?.as_of ? formatShortDate(ctx.data.as_of, t) : "—"} />
            <DataRow s={s} label={t.lastSync} value={ctx.data?.fetched_at_utc ? formatShortDate(ctx.data.fetched_at_utc, t, true) : "—"} />
          </View>
          {sourceUrl ? (
            <AnimatedPressable onPress={() => openExternal(sourceUrl)} contentStyle={s.sourceButton} accessibilityLabel={t.openSource} reduceMotion={reduce}>
              <Ionicons name="open-outline" size={17} color={p.ink} />
              <Text style={s.sourceButtonText}>{t.openSource}</Text>
            </AnimatedPressable>
          ) : null}
        </View>

        <Section s={s} title={t.appSupport}>
          {ctx.canLoadAds ? (
            <>
              <SettingsRow
                s={s}
                theme={theme}
                icon="gift-outline"
                label={t.extrasTitle}
                detail={ctx.reward.unlocked ? t.extrasActive(ctx.reward.minutesLeft) : t.extrasDetail}
                onPress={() => (ctx.reward.unlocked ? ctx.showToast(t.extrasActive(ctx.reward.minutesLeft)) : ctx.openRewardModal())}
              />
              <Divider s={s} />
            </>
          ) : null}
          <SettingsRow s={s} theme={theme} icon="mail-outline" label={t.feedback} detail={t.feedbackSubtitle} onPress={ctx.openFeedback} />
          <Divider s={s} />
          <SettingsRow s={s} theme={theme} icon="star-outline" label={t.rateApp} detail={t.rateAppSubtitle} onPress={ctx.openStoreReview} />
          <Divider s={s} />
          <SettingsRow s={s} theme={theme} icon="share-social-outline" label={t.shareApp} detail={t.shareAppSubtitle} onPress={shareApp} />
        </Section>

        <Section s={s} title={t.aboutSection}>
          {ctx.privacyOptions ? (
            <>
              <SettingsRow s={s} theme={theme} icon="options-outline" label={t.adPrivacyChoices} detail={t.adPrivacyDetail} onPress={async () => {
                if (!await ctx.showPrivacyOptions()) ctx.showToast(t.adOptionsUnavailable);
              }} />
              <Divider s={s} />
            </>
          ) : null}
          <SettingsRow s={s} theme={theme} icon="shield-checkmark-outline" label={t.privacyPolicy} detail={t.privacyPolicySubtitle} external onPress={() => openExternal(PRIVACY_URL)} />
          <Divider s={s} />
          <SettingsRow s={s} theme={theme} icon="document-text-outline" label={t.termsOfUse} detail={t.termsOfUseSubtitle} external onPress={() => openExternal(TERMS_URL)} />
        </Section>

        <View style={s.footer}>
          <Text style={s.footerBrand}>Karburanti Sot</Text>
          <Text style={s.footerText}>{t.independentApp}</Text>
          {version ? <Text style={s.footerText}>{t.version} {version}</Text> : null}
        </View>
      </ScrollView>

      <BottomSheet theme={theme} open={languageOpen} title={t.chooseLanguage} closeLabel={t.close} onClose={() => setLanguageOpen(false)}>
        <View style={s.sheetOptions}>
          <SheetOption s={s} theme={theme} label="English" detail="EN" selected={ctx.lang === "en"} onPress={() => { ctx.setLang("en"); setLanguageOpen(false); }} />
          <SheetOption s={s} theme={theme} label="Shqip" detail="SQ" selected={ctx.lang === "sq"} onPress={() => { ctx.setLang("sq"); setLanguageOpen(false); }} />
        </View>
      </BottomSheet>

      <BottomSheet theme={theme} open={currencyOpen} title={t.chooseCurrency} closeLabel={t.close} onClose={() => setCurrencyOpen(false)}>
        <View style={s.sheetOptions}>
          <SheetOption s={s} theme={theme} label="Euro" detail="EUR" selected={ctx.effectiveCurrencyMode === "eur"} onPress={() => { ctx.setCurrencyMode("eur"); setCurrencyOpen(false); }} />
          <SheetOption s={s} theme={theme} label={t.currencyLocal} detail={ctx.currency} selected={ctx.effectiveCurrencyMode === "local"} disabled={!ctx.canLocal} helper={!ctx.canLocal ? t.fxUnavailable : undefined} onPress={() => { ctx.setCurrencyMode("local"); setCurrencyOpen(false); }} />
        </View>
      </BottomSheet>
    </View>
  );
}
