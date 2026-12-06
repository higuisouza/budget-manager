export type SuggestionSource = {
  name: string;
  categoryId: string | null;
  amountCents: number;
};

export type TransactionSuggestion = SuggestionSource;

function suggestionKey(name: string) {
  return name.trim().toLocaleLowerCase();
}

export function buildSuggestions(
  rows: SuggestionSource[],
  term: string,
  limit: number,
): TransactionSuggestion[] {
  const needle = suggestionKey(term);
  const seen = new Set<string>();
  const unique: TransactionSuggestion[] = [];

  for (const row of rows) {
    const key = suggestionKey(row.name);

    if (key === "" || seen.has(key)) continue;

    seen.add(key);
    unique.push({
      name: row.name.trim(),
      categoryId: row.categoryId,
      amountCents: row.amountCents,
    });
  }

  const startsWith = unique.filter((row) =>
    suggestionKey(row.name).startsWith(needle),
  );
  const contains = unique.filter(
    (row) => !suggestionKey(row.name).startsWith(needle),
  );

  return [...startsWith, ...contains].slice(0, limit);
}
