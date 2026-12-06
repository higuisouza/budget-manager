import { ref } from "@budget-manager/i18n";
import {
  CARD_AFFECTING_KINDS,
  CategoryType,
  TransactionKind,
  TransactionStatus,
  type CardPaymentFormDto,
  type CardPurchaseFormDto,
  type ImportTransactionRowDto,
  type TransactionFormDto,
  type TransactionFormKind,
  type TransferFormDto,
} from "@budget-manager/schemas";
import { randomUUID } from "node:crypto";
import { ConflictError, NotFoundError } from "../../errors";
import type { CreditCardService } from "../credit-card";
import { buildImportInsertValues, importBillKey } from "./import-values";
import type { TransactionFilters, TransactionRepository } from "./repository";
import { buildTransactionSummary } from "./summary";
import { buildSuggestions } from "./suggestions";

function categoryTypeForKind(kind: TransactionKind): CategoryType | null {
  if (kind === TransactionKind.INCOME) return CategoryType.INCOME;

  if (
    kind === TransactionKind.EXPENSE ||
    kind === TransactionKind.CREDIT_CARD_PURCHASE
  ) {
    return CategoryType.EXPENSE;
  }

  return null;
}

const SUGGESTION_LIMIT = 5;
const SUGGESTION_SCAN_LIMIT = 200;

const KIND_TO_CATEGORY_TYPE: Record<TransactionFormKind, CategoryType> = {
  [TransactionKind.INCOME]: CategoryType.INCOME,
  [TransactionKind.EXPENSE]: CategoryType.EXPENSE,
};

export class TransactionService {
  constructor(
    private readonly repository: TransactionRepository,
    /** Owns statement cycles, so bills stay a credit-card concern. */
    private readonly creditCards: CreditCardService,
  ) {}

  async getById({ id, userId }: { id: string; userId: string }) {
    const existing = await this.repository.findListRowById({ id, userId });

    if (!existing) {
      throw new NotFoundError("error.notFound.transaction");
    }

    return existing;
  }

  async getAll({
    userId,
    limit,
    offset,
    order = "asc",
    ...filters
  }: TransactionFilters & {
    userId: string;
    limit: number;
    offset: number;
    order?: "asc" | "desc";
  }) {
    const [rows, total] = await Promise.all([
      this.repository.getAll({ userId, limit, offset, order, ...filters }),
      this.repository.count({ userId, ...filters }),
    ]);

    return { rows, total, limit, offset };
  }

  async getSuggestions({
    userId,
    kind,
    search,
  }: {
    userId: string;
    kind: TransactionKind;
    search: string;
  }) {
    const rows = await this.repository.recentByName({
      userId,
      kind,
      search,
      limit: SUGGESTION_SCAN_LIMIT,
    });

    return buildSuggestions(rows, search, SUGGESTION_LIMIT);
  }

  /**
   * The figures under the list. Takes the list's own filters minus pagination:
   * they describe every matching row, so turning a page must not refetch them.
   */
  async getSummary({
    userId,
    ...filters
  }: TransactionFilters & { userId: string }) {
    const [wallets, walletMovements, rangeMovements] = await Promise.all([
      this.repository.listActiveWallets({ userId }),
      this.repository.getWalletMovementTotals({
        userId,
        dateTo: filters.dateTo,
      }),
      this.repository.getCurrencyMovementTotals({ userId, ...filters }),
    ]);

    return {
      currencies: buildTransactionSummary({
        wallets,
        walletMovements,
        rangeMovements,
      }),
    };
  }

  async getTransfer({
    transferGroupId,
    userId,
  }: {
    transferGroupId: string;
    userId: string;
  }) {
    const legs = await this.repository.findTransferLegs({
      transferGroupId,
      userId,
    });

    if (legs.length === 0) {
      throw new NotFoundError("error.notFound.transfer");
    }

    return legs;
  }

  async create({
    id,
    userId,
    transaction,
  }: {
    id?: string;
    userId: string;
    transaction: TransactionFormDto;
  }) {
    const replayed = await this.findReplay({ id, userId });

    if (replayed) {
      return replayed;
    }

    await this.assertReferences({ userId, transaction });

    const created = await this.repository.create({
      id,
      userId,
      transaction,
      paidAt: transaction.status === TransactionStatus.PAID ? new Date() : null,
    });

    const row = created ?? (await this.findReplay({ id, userId }));

    if (!row) {
      throw new Error("Transaction insert returned no row");
    }

    return row;
  }

  private async findReplay({ id, userId }: { id?: string; userId: string }) {
    if (!id) {
      return null;
    }

    const owner = await this.repository.findOwnerById({ id });

    if (owner === null) {
      return null;
    }

    if (owner !== userId) {
      throw new ConflictError("error.conflict.clientIdTaken");
    }

    return await this.repository.findById({ id, userId });
  }

  /**
   * A validated CSV lands as one batch: every reference is asserted before a
   * single row is written, so a bad id imports nothing rather than half a
   * file, and the whole set then goes in as one multi-row insert.
   */
  async importRows({
    userId,
    rows,
  }: {
    userId: string;
    rows: ImportTransactionRowDto[];
  }) {
    await this.assertImportReferences({ userId, rows });

    const billIdByCardAndDate = await this.resolveImportBills({ userId, rows });

    const inserted = await this.repository.insertMany({
      values: buildImportInsertValues({
        userId,
        rows,
        billIdByCardAndDate,
        now: new Date(),
      }),
    });

    return { count: inserted.length };
  }

  private async assertImportReferences({
    userId,
    rows,
  }: {
    userId: string;
    rows: ImportTransactionRowDto[];
  }) {
    const walletIds = new Set<string>();
    const cardIds = new Set<string>();
    const categoryChecks = new Map<
      string,
      { categoryId: string; kind: TransactionFormKind | null }
    >();

    for (const row of rows) {
      if (row.target === "card") {
        cardIds.add(row.creditCardId);
      } else {
        walletIds.add(row.walletId);
      }

      if (row.categoryId) {
        const kind = row.target === "card" ? null : row.kind;

        categoryChecks.set(`${row.categoryId}:${kind ?? "card"}`, {
          categoryId: row.categoryId,
          kind,
        });
      }
    }

    await Promise.all([
      ...[...walletIds].map(async (id) => {
        const wallet = await this.repository.findWalletById({ id, userId });

        if (!wallet) {
          throw new NotFoundError("error.notFound.wallet");
        }
      }),
      ...[...cardIds].map((creditCardId) =>
        this.assertCard({ userId, creditCardId }),
      ),
      ...[...categoryChecks.values()].map(({ categoryId, kind }) =>
        kind
          ? this.assertCategoryForKind({ userId, categoryId, kind })
          : this.assertExpenseCategory({ userId, categoryId }),
      ),
    ]);
  }

  /** One statement lookup per unique card, shared by every date it carries. */
  private async resolveImportBills({
    userId,
    rows,
  }: {
    userId: string;
    rows: ImportTransactionRowDto[];
  }) {
    const datesByCard = new Map<string, Set<string>>();

    for (const row of rows) {
      if (row.target !== "card") {
        continue;
      }

      const dates = datesByCard.get(row.creditCardId) ?? new Set<string>();

      dates.add(row.occurrenceDate);
      datesByCard.set(row.creditCardId, dates);
    }

    const billIdByCardAndDate = new Map<string, string>();

    for (const [creditCardId, dates] of datesByCard) {
      const { billIdByDate } = await this.creditCards.ensureBillsFor({
        userId,
        creditCardId,
        dates: [...dates],
      });

      for (const [date, billId] of billIdByDate) {
        billIdByCardAndDate.set(importBillKey(creditCardId, date), billId);
      }
    }

    return billIdByCardAndDate;
  }

  async update({
    id,
    userId,
    transaction,
  }: {
    id: string;
    userId: string;
    transaction: TransactionFormDto;
  }) {
    const existing = await this.repository.findById({ id, userId });

    if (!existing) {
      throw new NotFoundError("error.notFound.transaction");
    }

    if (existing.transferGroupId) {
      throw new ConflictError("error.conflict.transferLegEdit");
    }

    // The plain form only carries income/expense fields; letting it rewrite a
    // card row would strand the card reference or silently change the kind.
    if (CARD_AFFECTING_KINDS.includes(existing.kind)) {
      throw new ConflictError("error.conflict.cardRowEdit");
    }

    await this.assertReferences({ userId, transaction });

    const updated = await this.repository.update({
      id,
      userId,
      patch: {
        ...transaction,
        paidAt: this.nextPaidAt({
          previousStatus: existing.status,
          previousPaidAt: existing.paidAt,
          nextStatus: transaction.status,
        }),
      },
    });

    if (!updated) {
      throw new NotFoundError("error.notFound.transaction");
    }

    return updated;
  }

  async createTransfer({
    id,
    userId,
    transfer,
  }: {
    id?: string;
    userId: string;
    transfer: TransferFormDto;
  }) {
    if (id) {
      const existing = await this.repository.findTransferLegs({
        transferGroupId: id,
        userId,
      });

      if (existing.length > 0) {
        return existing;
      }
    }

    await this.assertTransferWallets({ userId, transfer });

    const { legs, ownedByUser } = await this.repository.createTransfer({
      userId,
      transferGroupId: id ?? randomUUID(),
      transfer,
      paidAt: transfer.status === TransactionStatus.PAID ? new Date() : null,
    });

    if (!ownedByUser) {
      throw new ConflictError("error.conflict.clientIdTaken");
    }

    if (legs.length !== 2) {
      throw new Error("Transfer insert did not return both legs");
    }

    return legs;
  }

  async updateTransfer({
    transferGroupId,
    userId,
    transfer,
  }: {
    transferGroupId: string;
    userId: string;
    transfer: TransferFormDto;
  }) {
    const existing = await this.repository.findTransferLegs({
      transferGroupId,
      userId,
    });

    if (existing.length !== 2) {
      throw new NotFoundError("error.notFound.transfer");
    }

    await this.assertTransferWallets({ userId, transfer });

    const outLeg = existing.find(
      (leg) => leg.kind === TransactionKind.TRANSFER_OUT,
    );

    const legs = await this.repository.updateTransfer({
      transferGroupId,
      userId,
      transfer,
      paidAt: this.nextPaidAt({
        previousStatus: outLeg?.status ?? TransactionStatus.WAITING_PAYMENT,
        previousPaidAt: outLeg?.paidAt ?? null,
        nextStatus: transfer.status,
      }),
    });

    if (legs.length !== 2) {
      throw new Error("Transfer update did not return both legs");
    }

    return legs;
  }

  async createCardPurchase({
    id,
    userId,
    purchase,
  }: {
    id?: string;
    userId: string;
    purchase: CardPurchaseFormDto;
  }) {
    const replayed = await this.findReplay({ id, userId });

    if (replayed) {
      return replayed;
    }

    await this.assertExpenseCategory({
      userId,
      categoryId: purchase.categoryId,
    });

    // Also validates the card belongs to the user.
    const { bill } = await this.creditCards.ensureBillFor({
      userId,
      creditCardId: purchase.creditCardId,
      date: purchase.occurrenceDate,
    });

    const created = await this.repository.createCardPurchase({
      id,
      userId,
      purchase,
      creditCardBillId: bill.id,
      paidAt: purchase.status === TransactionStatus.PAID ? new Date() : null,
    });

    const row = created ?? (await this.findReplay({ id, userId }));

    if (!row) {
      throw new Error("Card purchase insert returned no row");
    }

    return row;
  }

  async updateCardPurchase({
    id,
    userId,
    purchase,
  }: {
    id: string;
    userId: string;
    purchase: CardPurchaseFormDto;
  }) {
    const existing = await this.findCardRow({
      id,
      userId,
      kind: TransactionKind.CREDIT_CARD_PURCHASE,
    });

    await this.assertExpenseCategory({
      userId,
      categoryId: purchase.categoryId,
    });

    // Re-resolved: moving the date or the card moves the statement too.
    const { bill } = await this.creditCards.ensureBillFor({
      userId,
      creditCardId: purchase.creditCardId,
      date: purchase.occurrenceDate,
    });

    const updated = await this.repository.updateCardPurchase({
      id,
      userId,
      purchase,
      creditCardBillId: bill.id,
      paidAt: this.nextPaidAt({
        previousStatus: existing.status,
        previousPaidAt: existing.paidAt,
        nextStatus: purchase.status,
      }),
    });

    if (!updated) {
      throw new NotFoundError("error.notFound.cardPurchase");
    }

    return updated;
  }

  async createCardPayment({
    userId,
    payment,
  }: {
    userId: string;
    payment: CardPaymentFormDto;
  }) {
    await this.assertPaymentAccounts({ userId, payment });

    const created = await this.repository.createCardPayment({
      userId,
      payment,
      paidAt: payment.status === TransactionStatus.PAID ? new Date() : null,
    });

    if (!created) {
      throw new Error("Card payment insert returned no row");
    }

    return created;
  }

  async updateCardPayment({
    id,
    userId,
    payment,
  }: {
    id: string;
    userId: string;
    payment: CardPaymentFormDto;
  }) {
    const existing = await this.findCardRow({
      id,
      userId,
      kind: TransactionKind.CREDIT_CARD_PAYMENT,
    });

    await this.assertPaymentAccounts({ userId, payment });

    const updated = await this.repository.updateCardPayment({
      id,
      userId,
      payment,
      paidAt: this.nextPaidAt({
        previousStatus: existing.status,
        previousPaidAt: existing.paidAt,
        nextStatus: payment.status,
      }),
    });

    if (!updated) {
      throw new NotFoundError("error.notFound.cardPayment");
    }

    return updated;
  }

  private async findCardRow({
    id,
    userId,
    kind,
  }: {
    id: string;
    userId: string;
    kind: TransactionKind;
  }) {
    const existing = await this.repository.findById({ id, userId });

    if (!existing || existing.kind !== kind) {
      throw new NotFoundError(
        kind === TransactionKind.CREDIT_CARD_PURCHASE
          ? "error.notFound.cardPurchase"
          : "error.notFound.cardPayment",
      );
    }

    return existing;
  }

  private async assertCard({
    userId,
    creditCardId,
  }: {
    userId: string;
    creditCardId: string;
  }) {
    const card = await this.repository.findCreditCardById({
      id: creditCardId,
      userId,
    });

    if (!card) {
      throw new NotFoundError("error.notFound.creditCard");
    }

    return card;
  }

  private async assertExpenseCategory({
    userId,
    categoryId,
  }: {
    userId: string;
    categoryId: string | null;
  }) {
    if (!categoryId) {
      return;
    }

    const category = await this.repository.findCategoryById({
      id: categoryId,
      userId,
    });

    if (!category) {
      throw new NotFoundError("error.notFound.category");
    }

    // A card purchase is spending, so an income category makes no sense on it.
    if (category.type !== CategoryType.EXPENSE) {
      throw new ConflictError("error.conflict.categoryOnCardPurchase", {
        categoryType: ref(`enum.categoryType.${category.type}.inline`),
      });
    }
  }

  private async assertPaymentAccounts({
    userId,
    payment,
  }: {
    userId: string;
    payment: CardPaymentFormDto;
  }) {
    const [card, wallet] = await Promise.all([
      this.assertCard({ userId, creditCardId: payment.creditCardId }),
      this.repository.findWalletById({ id: payment.walletId, userId }),
    ]);

    if (!wallet) {
      throw new NotFoundError("error.notFound.wallet");
    }

    if (card.currencyCode !== wallet.currencyCode) {
      throw new ConflictError("error.conflict.paymentWalletCurrency", {
        cardCurrency: card.currencyCode,
        walletCurrency: wallet.currencyCode,
      });
    }

    if (payment.creditCardBillId) {
      await this.creditCards.assertBillForCard({
        userId,
        creditCardBillId: payment.creditCardBillId,
        creditCardId: payment.creditCardId,
      });
    }
  }

  async markPaid({ id, userId }: { id: string; userId: string }) {
    const existing = await this.repository.findById({ id, userId });

    if (!existing) {
      throw new NotFoundError("error.notFound.transaction");
    }

    if (existing.status === TransactionStatus.CANCELLED) {
      throw new ConflictError("error.conflict.cancelledCannotBePaid");
    }

    if (existing.transferGroupId) {
      const legs = await this.repository.updateTransferGroupStatus({
        transferGroupId: existing.transferGroupId,
        userId,
        status: TransactionStatus.PAID,
        paidAt: new Date(),
      });

      const leg = legs.find((row) => row.id === id);

      if (!leg) {
        throw new NotFoundError("error.notFound.transaction");
      }

      return leg;
    }

    const updated = await this.repository.update({
      id,
      userId,
      patch: { status: TransactionStatus.PAID, paidAt: new Date() },
    });

    if (!updated) {
      throw new NotFoundError("error.notFound.transaction");
    }

    return updated;
  }

  async markPaidMany({ ids, userId }: { ids: string[]; userId: string }) {
    let count = 0;

    for (const id of new Set(ids)) {
      const existing = await this.repository.findById({ id, userId });

      if (existing?.status !== TransactionStatus.WAITING_PAYMENT) {
        continue;
      }

      await this.markPaid({ id, userId });
      count += 1;
    }

    return { count };
  }

  async deleteMany({ ids, userId }: { ids: string[]; userId: string }) {
    const groups = new Set<string>();
    let count = 0;

    for (const id of new Set(ids)) {
      const existing = await this.repository.findById({ id, userId });

      if (!existing) continue;

      if (existing.transferGroupId) {
        if (groups.has(existing.transferGroupId)) continue;
        groups.add(existing.transferGroupId);
      }

      await this.delete({ id, userId });
      count += 1;
    }

    return { count };
  }

  async setCategoryMany({
    ids,
    userId,
    categoryId,
  }: {
    ids: string[];
    userId: string;
    categoryId: string | null;
  }) {
    let categoryType: CategoryType | null = null;

    if (categoryId) {
      const category = await this.repository.findCategoryById({
        id: categoryId,
        userId,
      });

      if (!category) {
        throw new NotFoundError("error.notFound.category");
      }

      categoryType = category.type;
    }

    const unique = new Set(ids);
    let count = 0;

    for (const id of unique) {
      const existing = await this.repository.findById({ id, userId });
      const expected = existing ? categoryTypeForKind(existing.kind) : null;

      if (!expected || (categoryType && categoryType !== expected)) continue;

      await this.repository.update({ id, userId, patch: { categoryId } });
      count += 1;
    }

    return { count, skipped: unique.size - count };
  }

  async delete({ id, userId }: { id: string; userId: string }) {
    const existing = await this.repository.findById({ id, userId });

    if (!existing) {
      throw new NotFoundError("error.notFound.transaction");
    }

    if (existing.transferGroupId) {
      await this.repository.deleteTransfer({
        transferGroupId: existing.transferGroupId,
        userId,
      });

      return { id };
    }

    await this.repository.delete({ id, userId });

    return { id };
  }

  async deleteTransfer({
    transferGroupId,
    userId,
  }: {
    transferGroupId: string;
    userId: string;
  }) {
    const legs = await this.repository.findTransferLegs({
      transferGroupId,
      userId,
    });

    if (legs.length === 0) {
      throw new NotFoundError("error.notFound.transfer");
    }

    await this.repository.deleteTransfer({ transferGroupId, userId });

    return { transferGroupId };
  }

  private nextPaidAt({
    previousStatus,
    previousPaidAt,
    nextStatus,
  }: {
    previousStatus: TransactionStatus;
    previousPaidAt: Date | null;
    nextStatus: TransactionStatus;
  }) {
    if (nextStatus !== TransactionStatus.PAID) {
      return null;
    }

    return previousStatus === TransactionStatus.PAID && previousPaidAt
      ? previousPaidAt
      : new Date();
  }

  private async assertTransferWallets({
    userId,
    transfer,
  }: {
    userId: string;
    transfer: TransferFormDto;
  }) {
    const [from, to] = await Promise.all([
      this.repository.findWalletById({ id: transfer.fromWalletId, userId }),
      this.repository.findWalletById({ id: transfer.toWalletId, userId }),
    ]);

    if (!from || !to) {
      throw new NotFoundError("error.notFound.wallet");
    }

    if (from.currencyCode !== to.currencyCode) {
      throw new ConflictError("error.conflict.transferCurrencyMismatch", {
        fromCurrency: from.currencyCode,
        toCurrency: to.currencyCode,
      });
    }
  }

  private async assertReferences({
    userId,
    transaction,
  }: {
    userId: string;
    transaction: TransactionFormDto;
  }) {
    const wallet = await this.repository.findWalletById({
      id: transaction.walletId,
      userId,
    });

    if (!wallet) {
      throw new NotFoundError("error.notFound.wallet");
    }

    await this.assertCategoryForKind({
      userId,
      categoryId: transaction.categoryId,
      kind: transaction.kind,
    });
  }

  private async assertCategoryForKind({
    userId,
    categoryId,
    kind,
  }: {
    userId: string;
    categoryId: string | null;
    kind: TransactionFormKind;
  }) {
    if (!categoryId) {
      return;
    }

    const category = await this.repository.findCategoryById({
      id: categoryId,
      userId,
    });

    if (!category) {
      throw new NotFoundError("error.notFound.category");
    }

    if (category.type !== KIND_TO_CATEGORY_TYPE[kind]) {
      throw new ConflictError("error.conflict.categoryOnTransaction", {
        categoryType: ref(`enum.categoryType.${category.type}.inline`),
        kind: ref(`enum.transactionKind.${kind}.inline`),
      });
    }
  }
}
