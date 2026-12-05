import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { QueuedRowItem } from "@/modules/offline/components/queued-rows";
import { useQueuedRows } from "@/modules/offline/components/use-queued-rows";
import { SPACING } from "@/theme/tokens";

export function SyncSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslate();
  const { rows, retry, discard } = useQueuedRows();
  const [discarding, setDiscarding] = useState<string | null>(null);

  return (
    <>
      <Sheet
        open={open && discarding === null}
        onClose={onClose}
        title={t("offline.sheet.title")}
        description={t("offline.sheet.description")}
      >
        <View style={{ gap: SPACING.sm }}>
          {rows.map((row) => (
            <View key={row.id} style={{ gap: SPACING.xs }}>
              <QueuedRowItem row={row} />
              {row.status === "failed" ? (
                <View style={{ gap: SPACING.sm, paddingHorizontal: SPACING.md }}>
                  {row.error ? (
                    <Text variant="meta" tone="destructive">
                      {row.error}
                    </Text>
                  ) : null}
                  <View style={{ flexDirection: "row", gap: SPACING.sm }}>
                    <Button
                      size="sm"
                      variant="outline"
                      label={t("common.retry")}
                      onPress={() => retry(row.id)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      label={t("offline.action.discard")}
                      onPress={() => setDiscarding(row.id)}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </Sheet>

      <ConfirmSheet
        open={open && discarding !== null}
        onOpenChange={(next) => {
          if (!next) {
            setDiscarding(null);
          }
        }}
        title={t("offline.discard.title")}
        description={t("offline.discard.description")}
        confirmLabel={t("offline.action.discard")}
        onConfirm={() => {
          if (discarding) {
            discard(discarding);
          }
          setDiscarding(null);
        }}
      />
    </>
  );
}
