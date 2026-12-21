import { StyleSheet } from "react-native";
import type { Theme } from "../../theme/theme";

export const makeAdBarStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      alignSelf: "stretch",
      marginTop: theme.m.s(2),
      marginBottom: theme.m.s(4),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.bg,
      minHeight: 50,
    },
  });
