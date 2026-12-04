import { formatDateString, translate } from "@budget-manager/i18n";
import { formatMinorUnits } from "@budget-manager/money";
import {
  BudgetIdInput,
  BudgetMonthInput,
  BudgetPeriodIdInput,
  CreateBudgetInput,
  ListBudgetsInput,
  SetBudgetActiveInput,
  SetBudgetPeriodAmountInput,
  UpdateBudgetInput,
} from "../modules/budget/validators";
import {
  CategoryIdInput,
  CreateCategoryInput,
  ListCategoriesInput,
  UpdateCategoryInput,
} from "../modules/category/validators";
import {
  CreateCreditCardInput,
  CreditCardIdInput,
  ListCreditCardBillsInput,
  ListCreditCardsInput,
  UpdateCreditCardInput,
} from "../modules/credit-card/validators";
import { DashboardSummaryInput } from "../modules/dashboard/validators";
import {
  CreateRecurringInput,
  ListRecurringInput,
  RecurringIdInput,
  SetRecurringActiveInput,
  UpdateRecurringInput,
} from "../modules/recurring/validators";
import {
  CreateCardPaymentInput,
  CreateCardPurchaseInput,
  CreateTransactionInput,
  CreateTransferInput,
  ListTransactionsInput,
  TransactionIdInput,
  TransactionSummaryInput,
  TransferGroupIdInput,
  UpdateCardPaymentInput,
  UpdateCardPurchaseInput,
  UpdateTransactionInput,
  UpdateTransferInput,
} from "../modules/transaction/validators";
import {
  CreateWalletInput,
  ListWalletsInput,
  UpdateWalletInput,
  WalletIdInput,
} from "../modules/wallet/validators";
import { defineTool, type KivoTool, type ToolEnv } from "./tool";

const MONEY =
  "Amounts are integers in the currency's minor units (cents for BRL/USD/EUR: R$ 12,34 is 1234).";
const DATES = "Dates are YYYY-MM-DD; months are YYYY-MM.";
const STATUS =
  "status is 'paid' for something that already happened and 'waiting_payment' for a bill still ahead.";
const FIND_IDS = "Look ids up with the matching list tool first; never invent one.";

function day(env: ToolEnv, value: string) {
  return formatDateString(env.locale, value, "day");
}

export const KIVO_TOOLS: KivoTool[] = [
  defineTool({
    name: "get_dashboard",
    title: "Get dashboard",
    access: "read",
    description: `Overview of one month, per currency: wallet balances, card debt, net worth, income, expenses, spending by category, budgets, unpaid statements and bills awaiting payment. Use this first to answer "how am I doing". Defaults to the current month. ${MONEY} ${DATES}`,
    input: DashboardSummaryInput.unwrap(),
    run: (env, input) => env.caller.dashboard.getSummary(input),
  }),
  defineTool({
    name: "list_transactions",
    title: "List transactions",
    access: "read",
    description: `Transactions in a date range (always pass dateFrom and dateTo; a month at a time works best), oldest first, paginated with limit/offset. Filter by search text, kind, status, walletId, creditCardId, categoryId ('none' for uncategorized) or repeats. Returns { rows, total, limit, offset }. ${MONEY} ${DATES}`,
    input: ListTransactionsInput.unwrap(),
    run: (env, input) => env.caller.transaction.getAll(input),
  }),
  defineTool({
    name: "get_transaction_totals",
    title: "Get transaction totals",
    access: "read",
    description: `Totals for the same filters as list_transactions, per currency: settled and projected wallet balances as of dateTo, income, expenses and net. Transfers and card payments count as neither income nor expense; a card purchase is the expense. ${MONEY} ${DATES}`,
    input: TransactionSummaryInput.unwrap(),
    run: (env, input) => env.caller.transaction.summary(input),
  }),
  defineTool({
    name: "get_transaction",
    title: "Get transaction",
    access: "read",
    description: `One wallet transaction (income, expense or a transfer leg) by id. ${MONEY}`,
    input: TransactionIdInput,
    run: (env, input) => env.caller.transaction.getById(input),
  }),
  defineTool({
    name: "get_transfer",
    title: "Get transfer",
    access: "read",
    description: `Both legs of a transfer between two wallets, by transferGroupId. ${MONEY}`,
    input: TransferGroupIdInput,
    run: (env, input) => env.caller.transaction.getTransfer(input),
  }),
  defineTool({
    name: "list_wallets",
    title: "List wallets",
    access: "read",
    description: `Wallets (bank accounts, cash, savings) with their current settled and projected balances. ${MONEY}`,
    input: ListWalletsInput.unwrap(),
    run: (env, input) => env.caller.wallet.getAll(input),
  }),
  defineTool({
    name: "list_categories",
    title: "List categories",
    access: "read",
    description:
      "Income and expense categories. A transaction may only use a category of its own type (income or expense).",
    input: ListCategoriesInput.unwrap(),
    run: (env, input) => env.caller.category.getAll(input),
  }),
  defineTool({
    name: "list_credit_cards",
    title: "List credit cards",
    access: "read",
    description: `Credit cards with limit, outstanding debt, available credit, closing and due days, and the default billing wallet. ${MONEY}`,
    input: ListCreditCardsInput.unwrap(),
    run: (env, input) => env.caller.creditCard.getAll(input),
  }),
  defineTool({
    name: "list_card_statements",
    title: "List card statements",
    access: "read",
    description: `Statements (bills) of one credit card, with period, closing and due dates, total, paid and remaining amounts and status. ${MONEY}`,
    input: ListCreditCardBillsInput,
    run: (env, input) => env.caller.creditCard.bills(input),
  }),
  defineTool({
    name: "list_budgets",
    title: "List budgets",
    access: "read",
    description: `Recurring spending limits, one per expense category and currency. ${MONEY}`,
    input: ListBudgetsInput.unwrap(),
    run: (env, input) => env.caller.budget.getAll(input),
  }),
  defineTool({
    name: "get_budget_month",
    title: "Get budget month",
    access: "read",
    description: `Every budgeted category for one month with its limit, settled spending, projected spending, remaining amount and status. Defaults to the current month. ${MONEY} ${DATES}`,
    input: BudgetMonthInput.unwrap(),
    run: (env, input) => env.caller.budget.getMonth(input),
  }),
  defineTool({
    name: "list_budget_months",
    title: "List budget months",
    access: "read",
    description: `The months a budget has laid down, including months whose limit was set by hand. ${MONEY}`,
    input: BudgetIdInput,
    run: (env, input) => env.caller.budget.periods(input),
  }),
  defineTool({
    name: "list_recurring_series",
    title: "List recurring series",
    access: "read",
    description: `Recurring transactions and installment purchases (series) and their schedules. ${MONEY}`,
    input: ListRecurringInput.unwrap(),
    run: (env, input) => env.caller.recurring.getAll(input),
  }),

  defineTool({
    name: "create_transaction",
    title: "Record income or expense",
    access: "write",
    description: `Record one income or expense in a wallet. kind is 'income' or 'expense'; categoryId must be a category of the same type, or null. For a card purchase use create_card_purchase, for moving money between wallets use create_transfer, for something that repeats use create_recurring_series. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: CreateTransactionInput,
    run: (env, input) => env.caller.transaction.create(input),
  }),
  defineTool({
    name: "update_transaction",
    title: "Edit income or expense",
    access: "write",
    description: `Replace every field of an income or expense. Transfer legs and card rows have their own update tools. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: UpdateTransactionInput,
    run: (env, input) => env.caller.transaction.update(input),
  }),
  defineTool({
    name: "mark_transaction_paid",
    title: "Mark as paid",
    access: "write",
    description: `Mark a transaction waiting for payment as paid. On a transfer leg it settles both legs. ${FIND_IDS}`,
    input: TransactionIdInput,
    run: (env, input) => env.caller.transaction.markPaid(input),
  }),
  defineTool({
    name: "create_transfer",
    title: "Transfer between wallets",
    access: "write",
    description: `Move money from one wallet to another of the same currency. Not income or expense. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: CreateTransferInput,
    run: (env, input) => env.caller.transaction.createTransfer(input),
  }),
  defineTool({
    name: "update_transfer",
    title: "Edit transfer",
    access: "write",
    description: `Replace every field of a transfer, by transferGroupId. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: UpdateTransferInput,
    run: (env, input) => env.caller.transaction.updateTransfer(input),
  }),
  defineTool({
    name: "create_card_purchase",
    title: "Record card purchase",
    access: "write",
    description: `Record a purchase on a credit card. It is the expense and lands on the statement its date falls in. For installments use create_recurring_series with kind 'credit_card_purchase' and recurrenceType 'fixed'. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: CreateCardPurchaseInput,
    run: (env, input) => env.caller.transaction.createCardPurchase(input),
  }),
  defineTool({
    name: "update_card_purchase",
    title: "Edit card purchase",
    access: "write",
    description: `Replace every field of a card purchase. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: UpdateCardPurchaseInput,
    run: (env, input) => env.caller.transaction.updateCardPurchase(input),
  }),
  defineTool({
    name: "pay_card_statement",
    title: "Pay card bill",
    access: "write",
    description: `Record a payment of a credit card bill from a wallet in the card's currency. Pass creditCardBillId (from list_card_statements) so the statement shows as paid; null only reduces the card's overall debt. Not an expense: the purchases already were. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: CreateCardPaymentInput,
    run: (env, input) => env.caller.transaction.createCardPayment(input),
  }),
  defineTool({
    name: "update_card_payment",
    title: "Edit card payment",
    access: "write",
    description: `Replace every field of a card bill payment. ${STATUS} ${MONEY} ${DATES} ${FIND_IDS}`,
    input: UpdateCardPaymentInput,
    run: (env, input) => env.caller.transaction.updateCardPayment(input),
  }),
  defineTool({
    name: "create_recurring_series",
    title: "Create recurring series",
    access: "write",
    description: `Create a repeating income, expense or card purchase. recurrenceType is 'weekly', 'monthly', 'yearly' or 'fixed' (a fixed number of installments, which then requires installments). interval is how many periods between occurrences. Set walletId for income/expense or creditCardId for a card purchase, never both. Upcoming rows are generated as waiting_payment. ${MONEY} ${DATES} ${FIND_IDS}`,
    input: CreateRecurringInput,
    run: (env, input) => env.caller.recurring.create(input),
  }),
  defineTool({
    name: "update_recurring_series",
    title: "Edit recurring series",
    access: "write",
    description: `Replace every field of a series. Only rows still waiting and dated today or later are regenerated; paid and past rows are kept. ${MONEY} ${DATES} ${FIND_IDS}`,
    input: UpdateRecurringInput,
    run: (env, input) => env.caller.recurring.update(input),
  }),
  defineTool({
    name: "pause_or_resume_series",
    title: "Pause or resume series",
    access: "write",
    description: `Pause (isActive false) or resume (isActive true) a series. Pausing removes upcoming unpaid rows; resuming lays them down again. ${FIND_IDS}`,
    input: SetRecurringActiveInput,
    run: (env, input) => env.caller.recurring.setActive(input),
  }),
  defineTool({
    name: "create_wallet",
    title: "Create wallet",
    access: "write",
    description: `Create a wallet. The currency cannot change once anything references the wallet. ${MONEY}`,
    input: CreateWalletInput,
    run: (env, input) => env.caller.wallet.create(input),
  }),
  defineTool({
    name: "update_wallet",
    title: "Edit wallet",
    access: "write",
    description: `Replace every field of a wallet. ${MONEY} ${FIND_IDS}`,
    input: UpdateWalletInput,
    run: (env, input) => env.caller.wallet.update(input),
  }),
  defineTool({
    name: "archive_wallet",
    title: "Archive wallet",
    access: "write",
    description: `Hide a wallet from new records while keeping its history. Reversible with unarchive_wallet. ${FIND_IDS}`,
    input: WalletIdInput,
    run: (env, input) => env.caller.wallet.archive(input),
  }),
  defineTool({
    name: "unarchive_wallet",
    title: "Unarchive wallet",
    access: "write",
    description: `Bring an archived wallet back. ${FIND_IDS}`,
    input: WalletIdInput,
    run: (env, input) => env.caller.wallet.unarchive(input),
  }),
  defineTool({
    name: "create_category",
    title: "Create category",
    access: "write",
    description:
      "Create an income or expense category with a palette colour. The type cannot change once anything references it.",
    input: CreateCategoryInput,
    run: (env, input) => env.caller.category.create(input),
  }),
  defineTool({
    name: "update_category",
    title: "Edit category",
    access: "write",
    description: `Replace every field of a category. ${FIND_IDS}`,
    input: UpdateCategoryInput,
    run: (env, input) => env.caller.category.update(input),
  }),
  defineTool({
    name: "archive_category",
    title: "Archive category",
    access: "write",
    description: `Hide a category from new records while keeping its history. ${FIND_IDS}`,
    input: CategoryIdInput,
    run: (env, input) => env.caller.category.archive(input),
  }),
  defineTool({
    name: "unarchive_category",
    title: "Unarchive category",
    access: "write",
    description: `Bring an archived category back. ${FIND_IDS}`,
    input: CategoryIdInput,
    run: (env, input) => env.caller.category.unarchive(input),
  }),
  defineTool({
    name: "create_credit_card",
    title: "Create credit card",
    access: "write",
    description: `Create a credit card. closeDay and dueDay are 1 to 28. ${MONEY} ${FIND_IDS}`,
    input: CreateCreditCardInput,
    run: (env, input) => env.caller.creditCard.create(input),
  }),
  defineTool({
    name: "update_credit_card",
    title: "Edit credit card",
    access: "write",
    description: `Replace every field of a credit card. ${MONEY} ${FIND_IDS}`,
    input: UpdateCreditCardInput,
    run: (env, input) => env.caller.creditCard.update(input),
  }),
  defineTool({
    name: "archive_credit_card",
    title: "Archive credit card",
    access: "write",
    description: `Hide a card from new records while keeping its history. ${FIND_IDS}`,
    input: CreditCardIdInput,
    run: (env, input) => env.caller.creditCard.archive(input),
  }),
  defineTool({
    name: "unarchive_credit_card",
    title: "Unarchive credit card",
    access: "write",
    description: `Bring an archived card back. ${FIND_IDS}`,
    input: CreditCardIdInput,
    run: (env, input) => env.caller.creditCard.unarchive(input),
  }),
  defineTool({
    name: "create_budget",
    title: "Create budget",
    access: "write",
    description: `Set a spending limit on one expense category in one currency. recurrenceType is 'monthly', 'yearly' or 'fixed' (then installments is the number of months); startsOn is a month. One budget per category and currency. ${MONEY} ${DATES} ${FIND_IDS}`,
    input: CreateBudgetInput,
    run: (env, input) => env.caller.budget.create(input),
  }),
  defineTool({
    name: "update_budget",
    title: "Edit budget",
    access: "write",
    description: `Change a budget for this month and every later month that was not set by hand. ${MONEY} ${DATES} ${FIND_IDS}`,
    input: UpdateBudgetInput,
    run: (env, input) => env.caller.budget.update(input),
  }),
  defineTool({
    name: "pause_or_resume_budget",
    title: "Pause or resume budget",
    access: "write",
    description: `Pause (isActive false) or resume (isActive true) a budget. ${FIND_IDS}`,
    input: SetBudgetActiveInput,
    run: (env, input) => env.caller.budget.setActive(input),
  }),
  defineTool({
    name: "set_budget_month_limit",
    title: "Set one month's limit",
    access: "write",
    description: `Override the limit of a single budget month (id from list_budget_months); later edits to the budget leave it alone. ${MONEY} ${FIND_IDS}`,
    input: SetBudgetPeriodAmountInput,
    run: (env, input) => env.caller.budget.setPeriodAmount(input),
  }),
  defineTool({
    name: "reset_budget_month_limit",
    title: "Reset one month's limit",
    access: "write",
    description: `Undo a hand-set month so it follows its budget again. ${FIND_IDS}`,
    input: BudgetPeriodIdInput,
    run: (env, input) => env.caller.budget.resetPeriod(input),
  }),

  defineTool({
    name: "delete_transaction",
    title: "Delete transaction",
    access: "delete",
    description: `Permanently delete a wallet transaction; on a transfer leg it deletes the whole transfer. The user is asked to confirm in their app before anything is deleted. ${FIND_IDS}`,
    input: TransactionIdInput,
    run: (env, input) => env.caller.transaction.delete(input),
    async confirm(env, input) {
      const row = await env.caller.transaction.getById(input);
      const wallet = row.walletId
        ? await env.caller.wallet.getById({ id: row.walletId })
        : null;

      return translate(env.locale, "mcp.confirm.deleteTransaction", {
        client: env.clientName,
        name: row.name,
        amount: formatMinorUnits(row.amountCents, wallet?.currencyCode ?? ""),
        date: day(env, row.occurrenceDate),
      });
    },
  }),
  defineTool({
    name: "delete_transfer",
    title: "Delete transfer",
    access: "delete",
    description: `Permanently delete both legs of a transfer. The user is asked to confirm in their app first. ${FIND_IDS}`,
    input: TransferGroupIdInput,
    run: (env, input) => env.caller.transaction.deleteTransfer(input),
    async confirm(env, input) {
      const [leg] = await env.caller.transaction.getTransfer(input);
      const wallet = leg?.walletId
        ? await env.caller.wallet.getById({ id: leg.walletId })
        : null;

      return translate(env.locale, "mcp.confirm.deleteTransfer", {
        client: env.clientName,
        amount: formatMinorUnits(leg?.amountCents ?? 0, wallet?.currencyCode ?? ""),
        date: leg ? day(env, leg.occurrenceDate) : "",
      });
    },
  }),
  defineTool({
    name: "delete_recurring_series",
    title: "Delete recurring series",
    access: "delete",
    description: `Delete a series and its upcoming unpaid rows; paid and past rows are kept. The user is asked to confirm in their app first. ${FIND_IDS}`,
    input: RecurringIdInput,
    run: (env, input) => env.caller.recurring.delete(input),
    async confirm(env, input) {
      const series = await env.caller.recurring.getById(input);

      return translate(env.locale, "mcp.confirm.deleteSeries", {
        client: env.clientName,
        name: series.name,
      });
    },
  }),
  defineTool({
    name: "delete_wallet",
    title: "Delete wallet",
    access: "delete",
    description: `Permanently delete a wallet nothing references (otherwise archive it). The user is asked to confirm in their app first. ${FIND_IDS}`,
    input: WalletIdInput,
    run: (env, input) => env.caller.wallet.delete(input),
    async confirm(env, input) {
      const wallet = await env.caller.wallet.getById(input);

      return translate(env.locale, "mcp.confirm.deleteWallet", {
        client: env.clientName,
        name: wallet.name,
      });
    },
  }),
  defineTool({
    name: "delete_category",
    title: "Delete category",
    access: "delete",
    description: `Permanently delete a category nothing references (otherwise archive it). The user is asked to confirm in their app first. ${FIND_IDS}`,
    input: CategoryIdInput,
    run: (env, input) => env.caller.category.delete(input),
    async confirm(env, input) {
      const category = await env.caller.category.getById(input);

      return translate(env.locale, "mcp.confirm.deleteCategory", {
        client: env.clientName,
        name: category.name,
      });
    },
  }),
  defineTool({
    name: "delete_credit_card",
    title: "Delete credit card",
    access: "delete",
    description: `Permanently delete a card nothing references (otherwise archive it). The user is asked to confirm in their app first. ${FIND_IDS}`,
    input: CreditCardIdInput,
    run: (env, input) => env.caller.creditCard.delete(input),
    async confirm(env, input) {
      const card = await env.caller.creditCard.getById(input);

      return translate(env.locale, "mcp.confirm.deleteCreditCard", {
        client: env.clientName,
        name: card.name,
      });
    },
  }),
  defineTool({
    name: "delete_budget",
    title: "Delete budget",
    access: "delete",
    description: `Delete a budget and its upcoming months; past months are kept. The user is asked to confirm in their app first. ${FIND_IDS}`,
    input: BudgetIdInput,
    run: (env, input) => env.caller.budget.delete(input),
    async confirm(env, input) {
      const budget = await env.caller.budget.getById(input);

      return translate(env.locale, "mcp.confirm.deleteBudget", {
        client: env.clientName,
        name: budget.categoryName,
      });
    },
  }),
];

export const KIVO_INSTRUCTIONS = [
  "Kivo is a personal finance app. Use these tools to read and manage the signed-in user's wallets, credit cards and their statements, transactions, recurring series, categories and budgets.",
  MONEY,
  "Totals are per currency and never summed across currencies.",
  DATES,
  "Start with get_dashboard for an overview. Look ids up with the list tools before writing.",
  "Every delete asks the user to confirm in their app; prefer archiving wallets, cards and categories that have history.",
].join(" ");
