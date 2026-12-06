import { subscribedProcedure, router } from "../../index";
import {
  CreateCardPaymentInput,
  CreateCardPurchaseInput,
  CreateTransactionInput,
  CreateTransferInput,
  ImportTransactionsInput,
  ListTransactionsInput,
  TransactionIdInput,
  TransactionIdsInput,
  SetTransactionsCategoryInput,
  TransactionSuggestionsInput,
  TransactionSummaryInput,
  TransferGroupIdInput,
  UpdateCardPaymentInput,
  UpdateCardPurchaseInput,
  UpdateTransactionInput,
  UpdateTransferInput,
} from "./validators";

export const transactionRouter = router({
  getById: subscribedProcedure
    .input(TransactionIdInput)
    .query(async ({ input, ctx }) => {
      return await ctx.services.transaction.getById({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),

  getAll: subscribedProcedure
    .input(ListTransactionsInput)
    .query(async ({ input, ctx }) => {
      const { limit, offset, order, ...filters } = input;

      return await ctx.services.transaction.getAll({
        userId: ctx.session.user.id,
        limit,
        offset,
        order,
        ...filters,
      });
    }),

  summary: subscribedProcedure
    .input(TransactionSummaryInput)
    .query(async ({ input, ctx }) => {
      return await ctx.services.transaction.getSummary({
        userId: ctx.session.user.id,
        ...input,
      });
    }),

  suggestions: subscribedProcedure
    .input(TransactionSuggestionsInput)
    .query(async ({ input, ctx }) => {
      return await ctx.services.transaction.getSuggestions({
        userId: ctx.session.user.id,
        ...input,
      });
    }),

  getTransfer: subscribedProcedure
    .input(TransferGroupIdInput)
    .query(async ({ input, ctx }) => {
      return await ctx.services.transaction.getTransfer({
        transferGroupId: input.transferGroupId,
        userId: ctx.session.user.id,
      });
    }),

  create: subscribedProcedure
    .input(CreateTransactionInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...transaction } = input;

      return await ctx.services.transaction.create({
        id,
        userId: ctx.session.user.id,
        transaction,
      });
    }),

  import: subscribedProcedure
    .input(ImportTransactionsInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.importRows({
        userId: ctx.session.user.id,
        rows: input.rows,
      });
    }),

  update: subscribedProcedure
    .input(UpdateTransactionInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...transaction } = input;

      return await ctx.services.transaction.update({
        id,
        userId: ctx.session.user.id,
        transaction,
      });
    }),

  createTransfer: subscribedProcedure
    .input(CreateTransferInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...transfer } = input;

      return await ctx.services.transaction.createTransfer({
        id,
        userId: ctx.session.user.id,
        transfer,
      });
    }),

  updateTransfer: subscribedProcedure
    .input(UpdateTransferInput)
    .mutation(async ({ input, ctx }) => {
      const { transferGroupId, ...transfer } = input;

      return await ctx.services.transaction.updateTransfer({
        transferGroupId,
        userId: ctx.session.user.id,
        transfer,
      });
    }),

  deleteTransfer: subscribedProcedure
    .input(TransferGroupIdInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.deleteTransfer({
        transferGroupId: input.transferGroupId,
        userId: ctx.session.user.id,
      });
    }),

  createCardPurchase: subscribedProcedure
    .input(CreateCardPurchaseInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...purchase } = input;

      return await ctx.services.transaction.createCardPurchase({
        id,
        userId: ctx.session.user.id,
        purchase,
      });
    }),

  updateCardPurchase: subscribedProcedure
    .input(UpdateCardPurchaseInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...purchase } = input;

      return await ctx.services.transaction.updateCardPurchase({
        id,
        userId: ctx.session.user.id,
        purchase,
      });
    }),

  createCardPayment: subscribedProcedure
    .input(CreateCardPaymentInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.createCardPayment({
        userId: ctx.session.user.id,
        payment: input,
      });
    }),

  updateCardPayment: subscribedProcedure
    .input(UpdateCardPaymentInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...payment } = input;

      return await ctx.services.transaction.updateCardPayment({
        id,
        userId: ctx.session.user.id,
        payment,
      });
    }),

  markPaid: subscribedProcedure
    .input(TransactionIdInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.markPaid({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),

  markPaidMany: subscribedProcedure
    .input(TransactionIdsInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.markPaidMany({
        ids: input.ids,
        userId: ctx.session.user.id,
      });
    }),

  deleteMany: subscribedProcedure
    .input(TransactionIdsInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.deleteMany({
        ids: input.ids,
        userId: ctx.session.user.id,
      });
    }),

  setCategoryMany: subscribedProcedure
    .input(SetTransactionsCategoryInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.setCategoryMany({
        ...input,
        userId: ctx.session.user.id,
      });
    }),

  delete: subscribedProcedure
    .input(TransactionIdInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.transaction.delete({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),
});
