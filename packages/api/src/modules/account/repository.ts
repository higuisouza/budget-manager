import type { Db } from "@budget-manager/db";
import { user } from "@budget-manager/db/schema/auth";
import { budgetPeriods, budgets } from "@budget-manager/db/schema/budget";
import { categories } from "@budget-manager/db/schema/category";
import { creditCards } from "@budget-manager/db/schema/creditCard";
import { creditCardBills } from "@budget-manager/db/schema/creditCardBill";
import { recurrenceRules } from "@budget-manager/db/schema/recurrenceRule";
import { transactionOccurrences } from "@budget-manager/db/schema/transactionOccurrence";
import { transactionTemplates } from "@budget-manager/db/schema/transactionTemplate";
import { wallets } from "@budget-manager/db/schema/wallet";
import { eq } from "drizzle-orm";

export class AccountRepository {
  constructor(private readonly db: Db) {}

  async reset(userId: string) {
    await this.db.transaction(async (tx) => {
      await tx
        .delete(transactionOccurrences)
        .where(eq(transactionOccurrences.userId, userId));
      await tx
        .delete(recurrenceRules)
        .where(eq(recurrenceRules.userId, userId));
      await tx
        .delete(transactionTemplates)
        .where(eq(transactionTemplates.userId, userId));
      await tx
        .delete(creditCardBills)
        .where(eq(creditCardBills.userId, userId));
      await tx.delete(budgetPeriods).where(eq(budgetPeriods.userId, userId));
      await tx.delete(budgets).where(eq(budgets.userId, userId));
      await tx.delete(creditCards).where(eq(creditCards.userId, userId));
      await tx.delete(wallets).where(eq(wallets.userId, userId));
      await tx.delete(categories).where(eq(categories.userId, userId));
      await tx
        .update(user)
        .set({ onboardingCompleted: false })
        .where(eq(user.id, userId));
    });
  }
}
