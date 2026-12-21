import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Theme } from "../../theme/theme";
import AnimatedPressable from "./AnimatedPressable";

export default function BottomSheet(props: {
  theme: Theme;
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  closeLabel?: string;
  avoidKeyboard?: boolean;
}) {
  const s = useMemo(() => makeStyles(props.theme), [props.theme]);
  const insets = useSafeAreaInsets();
  const reduced = props.theme.motion.reduced;
  // The backdrop fades with the Modal; only the sheet itself slides up.
  const slide = useRef(new Animated.Value(reduced ? 0 : 1)).current;
  useEffect(() => {
    if (!props.open) return;
    slide.setValue(reduced ? 0 : 1);
    if (!reduced) Animated.timing(slide, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [props.open, reduced, slide]);
  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [0, 420] });
  const body = props.scroll === false ? props.children : <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{props.children}</ScrollView>;

  return (
    <Modal
      visible={props.open}
      transparent
      animationType={reduced ? "none" : "fade"}
      onRequestClose={props.onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={s.backdrop}
        enabled={!!props.avoidKeyboard}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} accessibilityRole="button" accessibilityLabel={props.closeLabel ?? "Close"} />
        <Animated.View style={[s.sheet, { paddingBottom: props.theme.m.s(18) + insets.bottom, transform: [{ translateY }] }]} accessibilityViewIsModal>
          <View style={s.handle} />
          <View style={s.header}>
            <Text style={s.title} accessibilityRole="header">{props.title}</Text>
            <AnimatedPressable
              onPress={props.onClose}
              contentStyle={s.close}
              reduceMotion={props.theme.motion.reduced}
              accessibilityLabel={props.closeLabel ?? "Close"}
            >
              <Ionicons name="close" size={20} color={props.theme.colors.text} />
            </AnimatedPressable>
          </View>
          <View style={s.body}>{body}</View>
          {props.footer ? <View style={s.footer}>{props.footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: theme.colors.overlay },
  sheet: {
    maxHeight: "88%",
    backgroundColor: theme.colors.surfaceRaised,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingBottom: theme.m.s(18),
  },
  handle: { width: 42, height: 5, borderRadius: 999, backgroundColor: theme.colors.border, alignSelf: "center", marginTop: 9 },
  header: { minHeight: 64, paddingHorizontal: theme.m.s(18), paddingVertical: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  title: { flex: 1, color: theme.colors.text, fontSize: theme.m.f(20), fontWeight: "900" },
  close: { width: 48, height: 48, borderRadius: theme.radius.md, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.pillBg },
  body: { flexShrink: 1, paddingHorizontal: theme.m.s(18) },
  footer: { paddingHorizontal: theme.m.s(18), paddingTop: theme.m.s(14), borderTopWidth: 1, borderTopColor: theme.colors.border },
});
