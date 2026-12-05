import { useIsOnline, useOutbox } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { SyncSheet } from "@/modules/offline/components/sync-sheet";
import { useColors } from "@/theme/theme-provider";
import { RADIUS, SPACING } from "@/theme/tokens";

export function SyncBanner() {
  const t = useTranslate();
  const colors = useColors();
  const online = useIsOnline();
  const { entries, pending, failed } = useOutbox();
  const [open, setOpen] = useState(false);

  if (online && entries.length === 0) {
    return null;
  }

  const lines = [
    online ? null : t("offline.banner.offline"),
    pending.length > 0
      ? online
        ? t("offline.banner.syncing", { count: pending.length })
        : t("offline.banner.waiting", { count: pending.length })
      : null,
    failed.length > 0
      ? t("offline.banner.failed", { count: failed.length })
      : null,
  ].filter((line): line is string => line !== null);

  const tone = failed.length > 0 ? colors.destructive : colors.contentSecondary;

  return (
    <View style={{ paddingHorizontal: SPACING.md, paddingBottom: SPACING.sm }}>
      <Pressable
        accessibilityRole={entries.length > 0 ? "button" : undefined}
        disabled={entries.length === 0}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.sm,
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.sm,
          borderRadius: RADIUS.lg,
          backgroundColor: pressed ? colors.accent : colors.muted,
        })}
      >
        <Feather
          name={online ? (failed.length > 0 ? "alert-circle" : "refresh-cw") : "wifi-off"}
          size={16}
          color={tone}
        />
        <Text variant="meta" style={{ flex: 1, color: tone }}>
          {lines.join(" · ")}
        </Text>
        {entries.length > 0 ? (
          <Text variant="metaMedium" tone="link">
            {t("offline.banner.review")}
          </Text>
        ) : null}
      </Pressable>

      <SyncSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}
