import type { Db } from "@budget-manager/db";
import { categories } from "@budget-manager/db/schema/category";
import { creditCards } from "@budget-manager/db/schema/creditCard";
import { recurrenceRules } from "@budget-manager/db/schema/recurrenceRule";
import { transactionOccurrences } from "@budget-manager/db/schema/transactionOccurrence";
import { wallets } from "@budget-manager/db/schema/wallet";
import {
  FILTER_NONE,
  TransactionKind,
  TransactionRepeats,
  type CardPaymentFormDto,
  type CardPurchaseFormDto,
  type CategoryColor,
  type CategoryType,
  type TransactionFormDto,
  type TransactionStatus,
  type TransferFormDto,
} from "@budget-manager/schemas";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  isNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { containsPattern } from "../../search";

const LISTED_KINDS = Object.values(TransactionKind);

/**
 * An occurrence belongs to a wallet or to a card, never both, so the owning
 * account's currency is whichever join matched.
 */
const ownerCurrency = sql<string>`coalesce(${wallets.currencyCode}, ${creditCards.currencyCode})`;

const TRANSACTION_PUBLIC_COLUMNS = {
  id: transactionOccurrences.id,
  kind: transactionOccurrences.kind,
  status: transactionOccurrences.status,
  name: transactionOccurrences.name,
  amountCents: transactionOccurrences.amountCents,
  occurrenceDate: transactionOccurrences.occurrenceDate,
  walletId: transactionOccurrences.walletId,
  categoryId: transactionOccurrences.categoryId,
  creditCardId: transactionOccurrences.creditCardId,
  creditCardBillId: transactionOccurrences.creditCardBillId,
  // What generated this row, per the design docs: a template is provenance,
  // not a separate thing the user manages.
  templateId: transactionOccurrences.templateId,
  transferGroupId: transactionOccurrences.transferGroupId,
  notes: transactionOccurrences.notes,
  paidAt: transactionOccurrences.paidAt,
  createdAt: transactionOccurrences.createdAt,
  updatedAt: transactionOccurrences.updatedAt,
} as const;

const TRANSACTION_LIST_COLUMNS = {
  ...TRANSACTION_PUBLIC_COLUMNS,
  walletName: wallets.name,
  creditCardName: creditCards.name,
  walletCurrencyCode: ownerCurrency,
  categoryName: categories.name,
  categoryColor: categories.color,
  recurrenceType: recurrenceRules.recurrenceType,
  recurrenceInterval: recurrenceRules.interval,
  recurrenceInstallments: recurrenceRules.installments,
} as const;

type TransactionRowShape = {
  status: string;
  kind: string;
};

type DomainRow<T> = Omit<T, "kind" | "status"> & {
  kind: TransactionKind;
  status: TransactionStatus;
};

function toDomainRow<T extends TransactionRowShape>(row: T): DomainRow<T> {
  return {
    ...row,
    kind: row.kind as TransactionKind,
    status: row.status as TransactionStatus,
  };
}

type ListRowShape = TransactionRowShape & { categoryColor: string | null };

type DomainListRow<T> = Omit<DomainRow<T>, "categoryColor"> & {
  categoryColor: CategoryColor | null;
};

function toDomainListRow<T extends ListRowShape>(row: T): DomainListRow<T> {
  return {
    ...toDomainRow(row),
    categoryColor: row.categoryColor as CategoryColor | null,
  };
}

export type TransactionUpdatePatch = Partial<
  Pick<
    typeof transactionOccurrences.$inferInsert,
    | "kind"
    | "status"
    | "name"
    | "amountCents"
    | "occurrenceDate"
    | "walletId"
    | "categoryId"
    | "notes"
    | "paidAt"
  >
>;

const UPDATABLE_FIELDS = [
  "kind",
  "status",
  "name",
  "amountCents",
  "occurrenceDate",
  "walletId",
  "categoryId",
  "notes",
  "paidAt",
] as const;

function pickTransactionUpdate(
  patch: TransactionUpdatePatch,
): TransactionUpdatePatch {
  const set: TransactionUpdatePatch = {};

  for (const field of UPDATABLE_FIELDS) {
    if (patch[field] !== undefined) {
      Object.assign(set, { [field]: patch[field] });
    }
  }

  return set;
}

export type TransactionFilters = {
  search?: string;
  kind?: TransactionKind;
  status?: TransactionStatus;
  walletId?: string;
  creditCardId?: string;
  categoryId?: string;
  repeats?: TransactionRepeats;
  dateFrom?: string;
  dateTo?: string;
};

/**
 * Shared by the list and its count, so a page total can never disagree with the
 * rows on the page. Only columns on `transaction_occurrences` are referenced,
 * which is why counting needs no join.
 */
function transactionFilter({
  userId,
  search,
  kind,
  status,
  walletId,
  creditCardId,
  categoryId,
  repeats,
  dateFrom,
  dateTo,
}: TransactionFilters & { userId: string }) {
  const conditions = [
    eq(transactionOccurrences.userId, userId),
    kind
      ? eq(transactionOccurrences.kind, kind)
      : inArray(transactionOccurrences.kind, LISTED_KINDS),
  ];

  if (search) {
    const pattern = containsPattern(search);
    const matches = or(
      ilike(transactionOccurrences.name, pattern),
      ilike(transactionOccurrences.notes, pattern),
    );

    if (matches) conditions.push(matches);
  }

  if (status) {
    conditions.push(eq(transactionOccurrences.status, status));
  }

  if (walletId) {
    conditions.push(eq(transactionOccurrences.walletId, walletId));
  }

  if (creditCardId) {
    conditions.push(eq(transactionOccurrences.creditCardId, creditCardId));
  }

  if (categoryId === FILTER_NONE) {
    conditions.push(isNull(transactionOccurrences.categoryId));
  } else if (categoryId) {
    conditions.push(eq(transactionOccurrences.categoryId, categoryId));
  }

  if (repeats === TransactionRepeats.ONE_OFF) {
    conditions.push(isNull(transactionOccurrences.templateId));
  } else if (repeats === TransactionRepeats.RECURRING) {
    conditions.push(isNotNull(transactionOccurrences.templateId));
  }

  if (dateFrom) {
    conditions.push(gte(transactionOccurrences.occurrenceDate, dateFrom));
  }

  if (dateTo) {
    conditions.push(lte(transactionOccurrences.occurrenceDate, dateTo));
  }

  return and(...conditions);
}

export class TransactionRepository {
  constructor(private readonly db: Db) {}

  async getAll({
    userId,
    limit,
    offset,
    order,
    ...filters
  }: TransactionFilters & {
    userId: string;
    limit: number;
    offset: number;
    order: "asc" | "desc";
  }) {
    const direction = order === "desc" ? desc : asc;

    const rows = await this.db
      .select(TRANSACTION_LIST_COLUMNS)
      .from(transactionOccurrences)
      .leftJoin(wallets, eq(wallets.id, transactionOccurrences.walletId))
      .leftJoin(
        creditCards,
        eq(creditCards.id, transactionOccurrences.creditCardId),
      )
      .leftJoin(
        categories,
        eq(categories.id, transactionOccurrences.categoryId),
      )
      .leftJoin(
        recurrenceRules,
        eq(recurrenceRules.templateId, transactionOccurrences.templateId),
      )
      .where(transactionFilter({ userId, ...filters }))
      .orderBy(
        direction(transactionOccurrences.occurrenceDate),
        direction(transactionOccurrences.id),
      )
      .limit(limit)
      .offset(offset);

    return rows.map(toDomainListRow);
  }

  async recentByName({
    userId,
    kind,
    search,
    limit,
  }: {
    userId: string;
    kind: TransactionKind;
    search: string;
    limit: number;
  }) {
    return this.db
      .select({
        name: transactionOccurrences.name,
        categoryId: transactionOccurrences.categoryId,
        amountCents: transactionOccurrences.amountCents,
        occurrenceDate: transactionOccurrences.occurrenceDate,
      })
      .from(transactionOccurrences)
      .where(
        and(
          eq(transactionOccurrences.userId, userId),
          eq(transactionOccurrences.kind, kind),
          ilike(transactionOccurrences.name, containsPattern(search)),
        ),
      )
      .orderBy(
        desc(transactionOccurrences.occurrenceDate),
        desc(transactionOccurrences.createdAt),
      )
      .limit(limit);
  }

  async count({
    userId,
    ...filters
  }: TransactionFilters & { userId: string }) {
    return this.db.$count(
      transactionOccurrences,
      transactionFilter({ userId, ...filters }),
    );
  }

  /** The wallets the summary's balance rows cover. */
  async listActiveWallets({ userId }: { userId: string }) {
    return this.db
      .select({
        id: wallets.id,
        currencyCode: wallets.currencyCode,
        openingBalanceCents: wallets.openingBalanceCents,
      })
      .from(wallets)
      .where(and(eq(wallets.userId, userId), eq(wallets.isArchived, false)));
  }

  /**
   * Wallet movements up to a day, so a balance can read "as of the end of the
   * range in view" instead of always meaning today. A plain GROUP BY with no
   * CASE: which kinds credit or debit is `computeWalletBalances`' business.
   */
  async getWalletMovementTotals({
    userId,
    dateTo,
  }: {
    userId: string;
    dateTo?: string;
  }) {
    const conditions = [
      eq(transactionOccurrences.userId, userId),
      isNotNull(transactionOccurrences.walletId),
    ];

    if (dateTo) {
      conditions.push(lte(transactionOccurrences.occurrenceDate, dateTo));
    }

    return this.db
      .select({
        walletId: transactionOccurrences.walletId,
        kind: transactionOccurrences.kind,
        status: transactionOccurrences.status,
        totalCents: sql<number>`sum(${transactionOccurrences.amountCents})`.mapWith(
          Number,
        ),
      })
      .from(transactionOccurrences)
      .where(and(...conditions))
      .groupBy(
        transactionOccurrences.walletId,
        transactionOccurrences.kind,
        transactionOccurrences.status,
      );
  }

  /**
   * One row per (currency, kind, status) over the same filter the list runs, so
   * the totals describe every matching row rather than the page on screen.
   */
  async getCurrencyMovementTotals({
    userId,
    ...filters
  }: TransactionFilters & { userId: string }) {
    return this.db
      .select({
        currencyCode: ownerCurrency,
        kind: transactionOccurrences.kind,
        status: transactionOccurrences.status,
        totalCents: sql<number>`sum(${transactionOccurrences.amountCents})`.mapWith(
          Number,
        ),
      })
      .from(transactionOccurrences)
      .leftJoin(wallets, eq(wallets.id, transactionOccurrences.walletId))
      .leftJoin(
        creditCards,
        eq(creditCards.id, transactionOccurrences.creditCardId),
      )
      .where(transactionFilter({ userId, ...filters }))
      .groupBy(
        ownerCurrency,
        transactionOccurrences.kind,
        transactionOccurrences.status,
      );
  }

  async findById({ id, userId }: { id: string; userId: string }) {
    const rows = await this.db
      .select(TRANSACTION_PUBLIC_COLUMNS)
      .from(transactionOccurrences)
      .where(
        and(
          eq(transactionOccurrences.id, id),
          eq(transactionOccurrences.userId, userId),
          inArray(transactionOccurrences.kind, LISTED_KINDS),
        ),
      )
      .limit(1);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  async findListRowById({ id, userId }: { id: string; userId: string }) {
    const rows = await this.db
      .select(TRANSACTION_LIST_COLUMNS)
      .from(transactionOccurrences)
      .leftJoin(wallets, eq(wallets.id, transactionOccurrences.walletId))
      .leftJoin(
        creditCards,
        eq(creditCards.id, transactionOccurrences.creditCardId),
      )
      .leftJoin(
        categories,
        eq(categories.id, transactionOccurrences.categoryId),
      )
      .leftJoin(
        recurrenceRules,
        eq(recurrenceRules.templateId, transactionOccurrences.templateId),
      )
      .where(
        and(
          eq(transactionOccurrences.id, id),
          eq(transactionOccurrences.userId, userId),
          inArray(transactionOccurrences.kind, LISTED_KINDS),
        ),
      )
      .limit(1);

    const row = rows[0];

    return row ? toDomainListRow(row) : null;
  }

  async findOwnerById({ id }: { id: string }) {
    const rows = await this.db
      .select({ userId: transactionOccurrences.userId })
      .from(transactionOccurrences)
      .where(eq(transactionOccurrences.id, id))
      .limit(1);

    return rows[0]?.userId ?? null;
  }

  async findTransferLegs({
    transferGroupId,
    userId,
  }: {
    transferGroupId: string;
    userId: string;
  }) {
    const rows = await this.db
      .select(TRANSACTION_PUBLIC_COLUMNS)
      .from(transactionOccurrences)
      .where(
        and(
          eq(transactionOccurrences.transferGroupId, transferGroupId),
          eq(transactionOccurrences.userId, userId),
        ),
      );

    return rows.map(toDomainRow);
  }

  async findWalletById({ id, userId }: { id: string; userId: string }) {
    const rows = await this.db
      .select({ id: wallets.id, currencyCode: wallets.currencyCode })
      .from(wallets)
      .where(and(eq(wallets.id, id), eq(wallets.userId, userId)))
      .limit(1);

    return rows[0] ?? null;
  }

  async findCategoryById({ id, userId }: { id: string; userId: string }) {
    const rows = await this.db
      .select({ id: categories.id, type: categories.type })
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.userId, userId)))
      .limit(1);

    const row = rows[0];

    return row ? { ...row, type: row.type as CategoryType } : null;
  }

  async create({
    id,
    userId,
    transaction,
    paidAt,
  }: {
    id?: string;
    userId: string;
    transaction: TransactionFormDto;
    paidAt: Date | null;
  }) {
    const rows = await this.db
      .insert(transactionOccurrences)
      .values({
        id,
        kind: transaction.kind,
        status: transaction.status,
        name: transaction.name,
        amountCents: transaction.amountCents,
        occurrenceDate: transaction.occurrenceDate,
        walletId: transaction.walletId,
        categoryId: transaction.categoryId,
        notes: transaction.notes,
        paidAt,
        userId,
      })
      .onConflictDoNothing({ target: transactionOccurrences.id })
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  /** One statement for the whole batch, so an import is all-or-nothing. */
  async insertMany({
    values,
  }: {
    values: (typeof transactionOccurrences.$inferInsert)[];
  }) {
    if (values.length === 0) {
      return [];
    }

    return this.db
      .insert(transactionOccurrences)
      .values(values)
      .returning({ id: transactionOccurrences.id });
  }

  async findCreditCardById({ id, userId }: { id: string; userId: string }) {
    const rows = await this.db
      .select({ id: creditCards.id, currencyCode: creditCards.currencyCode })
      .from(creditCards)
      .where(and(eq(creditCards.id, id), eq(creditCards.userId, userId)))
      .limit(1);

    return rows[0] ?? null;
  }

  async createCardPurchase({
    id,
    userId,
    purchase,
    creditCardBillId,
    paidAt,
  }: {
    id?: string;
    userId: string;
    purchase: CardPurchaseFormDto;
    creditCardBillId: string | null;
    paidAt: Date | null;
  }) {
    const rows = await this.db
      .insert(transactionOccurrences)
      .values({
        id,
        kind: TransactionKind.CREDIT_CARD_PURCHASE,
        status: purchase.status,
        name: purchase.name,
        amountCents: purchase.amountCents,
        occurrenceDate: purchase.occurrenceDate,
        // No wallet: the debt sits on the card until a bill payment settles it.
        walletId: null,
        creditCardId: purchase.creditCardId,
        creditCardBillId,
        categoryId: purchase.categoryId,
        notes: purchase.notes,
        paidAt,
        userId,
      })
      .onConflictDoNothing({ target: transactionOccurrences.id })
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  async createCardPayment({
    userId,
    payment,
    paidAt,
  }: {
    userId: string;
    payment: CardPaymentFormDto;
    paidAt: Date | null;
  }) {
    const rows = await this.db
      .insert(transactionOccurrences)
      .values({
        kind: TransactionKind.CREDIT_CARD_PAYMENT,
        status: payment.status,
        name: payment.name,
        amountCents: payment.amountCents,
        occurrenceDate: payment.occurrenceDate,
        walletId: payment.walletId,
        creditCardId: payment.creditCardId,
        creditCardBillId: payment.creditCardBillId,
        categoryId: null,
        notes: payment.notes,
        paidAt,
        userId,
      })
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  async updateCardPurchase({
    id,
    userId,
    purchase,
    creditCardBillId,
    paidAt,
  }: {
    id: string;
    userId: string;
    purchase: CardPurchaseFormDto;
    creditCardBillId: string | null;
    paidAt: Date | null;
  }) {
    const rows = await this.db
      .update(transactionOccurrences)
      .set({
        status: purchase.status,
        name: purchase.name,
        amountCents: purchase.amountCents,
        occurrenceDate: purchase.occurrenceDate,
        creditCardId: purchase.creditCardId,
        creditCardBillId,
        categoryId: purchase.categoryId,
        notes: purchase.notes,
        paidAt,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(transactionOccurrences.id, id),
          eq(transactionOccurrences.userId, userId),
          eq(
            transactionOccurrences.kind,
            TransactionKind.CREDIT_CARD_PURCHASE,
          ),
        ),
      )
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  async updateCardPayment({
    id,
    userId,
    payment,
    paidAt,
  }: {
    id: string;
    userId: string;
    payment: CardPaymentFormDto;
    paidAt: Date | null;
  }) {
    const rows = await this.db
      .update(transactionOccurrences)
      .set({
        status: payment.status,
        name: payment.name,
        amountCents: payment.amountCents,
        occurrenceDate: payment.occurrenceDate,
        creditCardId: payment.creditCardId,
        creditCardBillId: payment.creditCardBillId,
        walletId: payment.walletId,
        notes: payment.notes,
        paidAt,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(transactionOccurrences.id, id),
          eq(transactionOccurrences.userId, userId),
          eq(transactionOccurrences.kind, TransactionKind.CREDIT_CARD_PAYMENT),
        ),
      )
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  async createTransfer({
    userId,
    transferGroupId,
    transfer,
    paidAt,
  }: {
    userId: string;
    transferGroupId: string;
    transfer: TransferFormDto;
    paidAt: Date | null;
  }) {
    const shared = {
      status: transfer.status,
      name: transfer.name,
      amountCents: transfer.amountCents,
      occurrenceDate: transfer.occurrenceDate,
      categoryId: null,
      notes: transfer.notes,
      transferGroupId,
      paidAt,
      userId,
    };

    return await this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${transferGroupId}))`,
      );

      const existing = await tx
        .select({
          ...TRANSACTION_PUBLIC_COLUMNS,
          userId: transactionOccurrences.userId,
        })
        .from(transactionOccurrences)
        .where(eq(transactionOccurrences.transferGroupId, transferGroupId));

      if (existing.length > 0) {
        return {
          replayed: true,
          ownedByUser: existing.every((leg) => leg.userId === userId),
          legs: existing.map(({ userId: _owner, ...leg }) => toDomainRow(leg)),
        };
      }

      const rows = await tx
        .insert(transactionOccurrences)
        .values([
          {
            ...shared,
            kind: TransactionKind.TRANSFER_OUT,
            walletId: transfer.fromWalletId,
          },
          {
            ...shared,
            kind: TransactionKind.TRANSFER_IN,
            walletId: transfer.toWalletId,
          },
        ])
        .returning(TRANSACTION_PUBLIC_COLUMNS);

      return { replayed: false, ownedByUser: true, legs: rows.map(toDomainRow) };
    });
  }

  async updateTransfer({
    transferGroupId,
    userId,
    transfer,
    paidAt,
  }: {
    transferGroupId: string;
    userId: string;
    transfer: TransferFormDto;
    paidAt: Date | null;
  }) {
    const shared = {
      status: transfer.status,
      name: transfer.name,
      amountCents: transfer.amountCents,
      occurrenceDate: transfer.occurrenceDate,
      notes: transfer.notes,
      paidAt,
      updatedAt: new Date(),
    };

    return await this.db.transaction(async (tx) => {
      const legs = [
        { kind: TransactionKind.TRANSFER_OUT, walletId: transfer.fromWalletId },
        { kind: TransactionKind.TRANSFER_IN, walletId: transfer.toWalletId },
      ];

      const updated = [];

      for (const leg of legs) {
        const rows = await tx
          .update(transactionOccurrences)
          .set({ ...shared, walletId: leg.walletId })
          .where(
            and(
              eq(transactionOccurrences.transferGroupId, transferGroupId),
              eq(transactionOccurrences.userId, userId),
              eq(transactionOccurrences.kind, leg.kind),
            ),
          )
          .returning(TRANSACTION_PUBLIC_COLUMNS);

        updated.push(...rows.map(toDomainRow));
      }

      return updated;
    });
  }

  async update({
    id,
    userId,
    patch,
  }: {
    id: string;
    userId: string;
    patch: TransactionUpdatePatch;
  }) {
    const set = pickTransactionUpdate(patch);

    if (Object.keys(set).length === 0) {
      return this.findById({ id, userId });
    }

    const rows = await this.db
      .update(transactionOccurrences)
      .set({ ...set, updatedAt: new Date() })
      .where(
        and(
          eq(transactionOccurrences.id, id),
          eq(transactionOccurrences.userId, userId),
          inArray(transactionOccurrences.kind, LISTED_KINDS),
        ),
      )
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    const row = rows[0];

    return row ? toDomainRow(row) : null;
  }

  async updateTransferGroupStatus({
    transferGroupId,
    userId,
    status,
    paidAt,
  }: {
    transferGroupId: string;
    userId: string;
    status: TransactionStatus;
    paidAt: Date | null;
  }) {
    const rows = await this.db
      .update(transactionOccurrences)
      .set({ status, paidAt, updatedAt: new Date() })
      .where(
        and(
          eq(transactionOccurrences.transferGroupId, transferGroupId),
          eq(transactionOccurrences.userId, userId),
        ),
      )
      .returning(TRANSACTION_PUBLIC_COLUMNS);

    return rows.map(toDomainRow);
  }

  async delete({ id, userId }: { id: string; userId: string }) {
    const rows = await this.db
      .delete(transactionOccurrences)
      .where(
        and(
          eq(transactionOccurrences.id, id),
          eq(transactionOccurrences.userId, userId),
          inArray(transactionOccurrences.kind, LISTED_KINDS),
        ),
      )
      .returning({ id: transactionOccurrences.id });

    return rows[0] ?? null;
  }

  async deleteTransfer({
    transferGroupId,
    userId,
  }: {
    transferGroupId: string;
    userId: string;
  }) {
    const rows = await this.db
      .delete(transactionOccurrences)
      .where(
        and(
          eq(transactionOccurrences.transferGroupId, transferGroupId),
          eq(transactionOccurrences.userId, userId),
        ),
      )
      .returning({ id: transactionOccurrences.id });

    return rows;
  }
}
