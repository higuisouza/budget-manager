import type { TransactionFiltersState } from "@budget-manager/client";
import { useExportTransactionsMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Feather } from "@expo/vector-icons";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { useColors } from "@/theme/theme-provider";

/**
 * A phone has no downloads folder, so the export goes to the share sheet the way
 * the import template does: every row the filters match, not just the page in view.
 */
export function ExportTransactionsButton({
  filters,
}: {
  filters: TransactionFiltersState;
}) {
  const t = useTranslate();
  const colors = useColors();
  const exportMutation = useExportTransactionsMutation();

  async function share() {
    const { csv } = await exportMutation.mutateAsync(filters);

    try {
      if (!(await Sharing.isAvailableAsync())) {
        toast.error(t("transaction.export.shareFailed"));

        return;
      }

      const target = new File(
        Paths.cache,
        t("transaction.export.fileName", {
          from: filters.dateFrom,
          to: filters.dateTo,
        }),
      );

      target.create({ overwrite: true });
      target.write(csv);

      await Sharing.shareAsync(target.uri, {
        mimeType: "text/csv",
        UTI: "public.comma-separated-values-text",
        dialogTitle: t("transaction.export.share"),
      });
    } catch {
      toast.error(t("transaction.export.shareFailed"));
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      label={
        exportMutation.isPending
          ? t("transaction.export.exporting")
          : t("transaction.export.trigger")
      }
      leading={<Feather name="download" size={16} color={colors.foreground} />}
      disabled={exportMutation.isPending}
      onPress={() => void share().catch(() => undefined)}
    />
  );
}
