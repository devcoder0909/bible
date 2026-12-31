export const Colors = {
  background: "#0B0E14",
  surface: "#141923",
  surfaceVariant: "#1D2433",
  primary: "#F2C572",
  onPrimary: "#1A1405",
  primaryContainer: "#3A2F17",
  onPrimaryContainer: "#FFE0A6",
  secondary: "#A7C0E8",
  onBackground: "#ECEFF4",
  onSurfaceVariant: "#B6C0D2",
  outline: "#333D52",
  error: "#F2B8B5",
} as const;

export const Typography = {
  headline: { fontSize: 28, lineHeight: 36, fontWeight: "600" as const },
  titleLarge: { fontSize: 22, lineHeight: 30, fontWeight: "600" as const },
  titleMedium: { fontSize: 19, lineHeight: 26, fontWeight: "500" as const },
  bodyLarge: { fontSize: 18, lineHeight: 26, fontWeight: "400" as const },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: "400" as const },
  labelLarge: { fontSize: 16, lineHeight: 22, fontWeight: "500" as const },
  labelMedium: { fontSize: 14, lineHeight: 20, fontWeight: "500" as const },
} as const;
