import {
  todayAsDateString,
  yesterdayAsDateString,
} from "@budget-manager/client";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";

/**
 * Nearly every entry happened today or yesterday, so those two are one click
 * rather than a trip through the calendar. The one already picked reads as
 * pressed.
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
    <div className="flex flex-row gap-1.5">
      {picks.map((pick) => (
        <Button
          key={pick.value}
          type="button"
          size="xs"
          variant={value === pick.value ? "secondary" : "ghost"}
          aria-pressed={value === pick.value}
          onClick={() => onValueChange(pick.value)}
        >
          {pick.label}
        </Button>
      ))}
    </div>
  );
}
