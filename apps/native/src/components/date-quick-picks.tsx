import {
  todayAsDateString,
  yesterdayAsDateString,
} from "@budget-manager/client";
import { useTranslate } from "@budget-manager/i18n/react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { SPACING } from "@/theme/tokens";

/**
 * Nearly every entry happened today or yesterday, so those two are one tap rather
 * than a trip through the calendar. The one already picked reads as pressed.
 */
export function DateQuickPicks({
  value,
  onValueChange,
}: {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const t = useTranslate();
  const picks = [
    { label: t("common.today"), value: todayAsDateString() },
    { label: t("common.yesterday"), value: yesterdayAsDateString() },
  ];

  return (
    <View style={{ flexDirection: "row", gap: SPACING.xs, marginTop: SPACING.xs }}>
      {picks.map((pick) => (
        <Button
          key={pick.value}
          size="xs"
          variant={value === pick.value ? "secondary" : "ghost"}
          label={pick.label}
          onPress={() => onValueChange(pick.value)}
        />
      ))}
    </View>
  );
}
