import type { TransactionFiltersState } from "@budget-manager/client";
import { useExportTransactionsMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { DownloadSimpleIcon } from "@phosphor-icons/react";

/**
 * Downloads every row the filters match — the period and every chip in the bar —
 * not just the page in view, in the import template's own columns.
 */
export function ExportTransactionsButton({
  filters,
  disabled,
}: {
  filters: TransactionFiltersState;
  disabled?: boolean;
}) {
  const t = useTranslate();
  const exportMutation = useExportTransactionsMutation();

  async function download() {
    const { csv } = await exportMutation.mutateAsync(filters);
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = t("transaction.export.fileName", {
      from: filters.dateFrom,
      to: filters.dateTo,
    });
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button
      variant="outline"
      title={t("transaction.export.label")}
      disabled={disabled || exportMutation.isPending}
      onClick={() => void download().catch(() => undefined)}
    >
      <DownloadSimpleIcon aria-hidden />
      {exportMutation.isPending
        ? t("transaction.export.exporting")
        : t("transaction.export.trigger")}
    </Button>
  );
}
