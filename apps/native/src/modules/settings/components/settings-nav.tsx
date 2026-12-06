import type { MessageKey } from "@budget-manager/i18n";
import { useTranslate } from "@budget-manager/i18n/react";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { useColors } from "@/theme/theme-provider";
import { CONTROL_HEIGHT, RADIUS, SPACING } from "@/theme/tokens";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

export const SETTINGS_SECTIONS = [
  { to: "/settings/profile", label: "settings.nav.profile", icon: "user" },
  { to: "/settings/security", label: "settings.nav.security", icon: "lock" },
  {
    to: "/settings/preferences",
    label: "settings.nav.preferences",
    icon: "sliders",
  },
  {
    to: "/settings/connected-apps",
    label: "settings.nav.connectedApps",
    icon: "link",
  },
  { to: "/settings/data", label: "settings.nav.data", icon: "database" },
] as const satisfies readonly {
  to: string;
  label: MessageKey;
  icon: FeatherName;
}[];

export function SettingsNav() {
  const t = useTranslate();
  const colors = useColors();
  const router = useRouter();

  return (
    <View accessibilityLabel={t("settings.nav.label")} style={{ gap: 2 }}>
      {SETTINGS_SECTIONS.map((section) => (
        <Pressable
          key={section.to}
          accessibilityRole="button"
          onPress={() => router.push(section.to)}
          style={({ pressed }) => ({
            minHeight: CONTROL_HEIGHT.default,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.md,
            paddingHorizontal: SPACING.md,
            borderRadius: RADIUS.lg,
            backgroundColor: pressed ? colors.accent : "transparent",
          })}
        >
          <Feather name={section.icon} size={20} color={colors.foreground} />
          <Text variant="bodyMedium" style={{ flex: 1 }}>
            {t(section.label)}
          </Text>
          <Feather
            name="chevron-right"
            size={18}
            color={colors.mutedForeground}
          />
        </Pressable>
      ))}
    </View>
  );
}
