import React, { useMemo, useState } from "react";
import { View } from "react-native";
import type { Theme } from "../../theme/theme";
import { ADS_ENABLED } from "../../constants/ads";
import { makeAdBarStyles } from "./AdBar.styles";

declare const require: (name: string) => any;

export default function AdBar(props: { theme: Theme; unitId: string }) {
  const s = useMemo(() => makeAdBarStyles(props.theme), [props.theme]);
  // Adaptive banners default to the full screen width; sizing to the slot keeps the creative uncropped.
  const [width, setWidth] = useState(0);
  if (!ADS_ENABLED || !props.unitId) return null;

  const { BannerAd, BannerAdSize } = require("react-native-google-mobile-ads");

  return (
    <View style={s.wrap} onLayout={(e) => {
      const next = Math.floor(e.nativeEvent.layout.width);
      if (next > 0 && Math.abs(next - width) > 1) setWidth(next);
    }}>
      {width > 0 ? <BannerAd key={width} unitId={props.unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} width={width} /> : null}
    </View>
  );
}
