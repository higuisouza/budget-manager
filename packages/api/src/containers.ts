import { db } from "@budget-manager/db";
import { AccountRepository, AccountService } from "./modules/account";
import { BudgetRepository, BudgetService } from "./modules/budget";
import { CategoryRepository, CategoryService } from "./modules/category";
import {
  CreditCardRepository,
  CreditCardService,
} from "./modules/credit-card";
import { DashboardRepository, DashboardService } from "./modules/dashboard";
import { RecurringRepository, RecurringService } from "./modules/recurring";
import {
  SubscriptionRepository,
  SubscriptionService,
} from "./modules/subscription";
import { TransactionRepository, TransactionService } from "./modules/transaction";
import { WalletRepository, WalletService } from "./modules/wallet";
import { McpAccessRepository } from "./mcp/repository";

const walletRepository = new WalletRepository(db);
const accountRepository = new AccountRepository(db);
const categoryRepository = new CategoryRepository(db);
const transactionRepository = new TransactionRepository(db);
const dashboardRepository = new DashboardRepository(db);
const creditCardRepository = new CreditCardRepository(db);
const recurringRepository = new RecurringRepository(db);
const budgetRepository = new BudgetRepository(db);
export const mcpAccessRepository = new McpAccessRepository(db);
const subscriptionRepository = new SubscriptionRepository(db);

const walletService = new WalletService(walletRepository);
const accountService = new AccountService(accountRepository);
const categoryService = new CategoryService(categoryRepository);
const creditCardService = new CreditCardService(creditCardRepository);
const transactionService = new TransactionService(
  transactionRepository,
  creditCardService,
);
const budgetService = new BudgetService(budgetRepository);
const dashboardService = new DashboardService(dashboardRepository);
const subscriptionService = new SubscriptionService(subscriptionRepository);
const recurringService = new RecurringService(
  recurringRepository,
  creditCardService,
);

export const services = {
  account: accountService,
  wallet: walletService,
  category: categoryService,
  transaction: transactionService,
  dashboard: dashboardService,
  creditCard: creditCardService,
  recurring: recurringService,
  budget: budgetService,
  subscription: subscriptionService,
};
