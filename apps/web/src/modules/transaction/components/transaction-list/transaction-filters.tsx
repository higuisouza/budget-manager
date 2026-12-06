import { FilterBar } from "@/components/filter-bar";
import { FilterSearch } from "@/components/filter-search";
import { FilterSelect, type FilterItem } from "@/components/filter-select";
import { categoryColorVar } from "@/modules/category/colors";
import { useCategoryOptionsQuery } from "@budget-manager/client/react";
import { useCreditCardOptionsQuery } from "@budget-manager/client/react";
import { useWalletOptionsQuery } from "@budget-manager/client/react";
import { useEnumLabels } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import {
  FILTER_NONE,
  TransactionKind,
  TransactionRepeats,
  TransactionStatus,
} from "@budget-manager/schemas";
import {
  cardAccountValue,
  clearedTransactionFilters,
  isTransactionFiltered,
  TRANSACTION_FILTER_ALL,
  walletAccountValue,
  type TransactionFiltersState,
} from "@budget-manager/client";

export function TransactionFilters({
  filters,
  onFiltersChange,
}: {
  filters: TransactionFiltersState;
  onFiltersChange: (filters: TransactionFiltersState) => void;
}) {
  const t = useTranslate();
  const labels = useEnumLabels();

  const kindItems: FilterItem[] = [
    { label: t("transaction.filter.allKinds"), value: TRANSACTION_FILTER_ALL },
    ...Object.values(TransactionKind).map((kind) => ({
      label: labels.transactionKind(kind),
      value: kind,
    })),
  ];

  const repeatsItems: FilterItem[] = [
    { label: t("transaction.filter.allRows"), value: TRANSACTION_FILTER_ALL },
    ...Object.values(TransactionRepeats).map((repeats) => ({
      label: labels.transactionRepeats(repeats),
      value: repeats,
    })),
  ];

  const statusItems: FilterItem[] = [
    {
      label: t("transaction.filter.allStatuses"),
      value: TRANSACTION_FILTER_ALL,
    },
    ...Object.values(TransactionStatus).map((status) => ({
      label: labels.transactionStatus(status),
      value: status,
    })),
  ];

  const { data: wallets } = useWalletOptionsQuery();
  const { data: cards } = useCreditCardOptionsQuery();
  const { data: categories } = useCategoryOptionsQuery();

  const accountItems: FilterItem[] = [
    { label: t("transaction.filter.allAccounts"), value: TRANSACTION_FILTER_ALL },
    ...(wallets ?? []).map((wallet) => ({
      label: wallet.name,
      value: walletAccountValue(wallet.id),
    })),
    ...(cards ?? []).map((card) => ({
      label: card.name,
      value: cardAccountValue(card.id),
    })),
  ];

  const categoryItems: FilterItem[] = [
    {
      label: t("transaction.filter.allCategories"),
      value: TRANSACTION_FILTER_ALL,
    },
    { label: t("category.uncategorized"), value: FILTER_NONE, color: null },
    ...(categories ?? []).map((category) => ({
      label: category.name,
      value: category.id,
      color: categoryColorVar(category.color),
    })),
  ];

  function patch(next: Partial<TransactionFiltersState>) {
    onFiltersChange({ ...filters, ...next });
  }

  return (
    <FilterBar
      isFiltered={isTransactionFiltered(filters)}
      onClear={() => onFiltersChange(clearedTransactionFilters(filters))}
    >
      <FilterSearch
        id="transaction-description-filter"
        label={t("common.description")}
        value={filters.search}
        onValueChange={(search) => patch({ search })}
      />

      <FilterSelect
        id="transaction-account-filter"
        label={t("common.account")}
        items={accountItems}
        value={filters.accountId}
        onValueChange={(accountId) => patch({ accountId })}
      />

      <FilterSelect
        id="transaction-category-filter"
        label={t("common.category")}
        items={categoryItems}
        value={filters.categoryId}
        onValueChange={(categoryId) => patch({ categoryId })}
      />

      <FilterSelect
        id="transaction-kind-filter"
        label={t("transaction.filter.kind")}
        items={kindItems}
        value={filters.kind}
        onValueChange={(value) =>
          patch({ kind: value as TransactionFiltersState["kind"] })
        }
      />

      <FilterSelect
        id="transaction-repeats-filter"
        label={t("transaction.column.repeats")}
        items={repeatsItems}
        value={filters.repeats}
        onValueChange={(value) =>
          patch({ repeats: value as TransactionFiltersState["repeats"] })
        }
      />

      <FilterSelect
        id="transaction-status-filter"
        label={t("common.status")}
        items={statusItems}
        value={filters.status}
        onValueChange={(value) =>
          patch({ status: value as TransactionFiltersState["status"] })
        }
      />
    </FilterBar>
  );
}
