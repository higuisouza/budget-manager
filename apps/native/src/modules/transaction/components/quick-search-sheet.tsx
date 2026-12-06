import type { TransactionRow } from "@budget-manager/client";
import {
  QUICK_SEARCH_MIN_LENGTH,
  useDebouncedValue,
  useTransactionSearchQuery,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";
import { View } from "react-native";

import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";

import { TransactionRows } from "./transaction-list/transaction-rows";

export function QuickSearchSheet({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (transaction: TransactionRow) => void;
}) {
  const t = useTranslate();
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term);
  const ready = debounced.trim().length >= QUICK_SEARCH_MIN_LENGTH;
  const { data, isFetching } = useTransactionSearchQuery(debounced);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("quickSearch.title")}
      description={t("quickSearch.description")}
    >
      <Input
        value={term}
        onChangeText={setTerm}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={t("quickSearch.label")}
        placeholder={t("quickSearch.label")}
      />
      <View style={{ opacity: isFetching ? 0.6 : 1 }}>
        {!ready ? (
          <Text tone="muted">
            {t("quickSearch.hint", { min: QUICK_SEARCH_MIN_LENGTH })}
          </Text>
        ) : data && data.rows.length === 0 ? (
          <Text tone="muted">{t("quickSearch.empty")}</Text>
        ) : data ? (
          <>
            <TransactionRows transactions={data.rows} onSelect={onSelect} />
            {data.total > data.rows.length && (
              <Text tone="muted">
                {t("quickSearch.more", {
                  shown: data.rows.length,
                  total: data.total,
                })}
              </Text>
            )}
          </>
        ) : null}
      </View>
    </Sheet>
  );
}
