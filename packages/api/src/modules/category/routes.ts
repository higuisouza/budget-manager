import { subscribedProcedure, router } from "../../index";
import {
  CategoryIdInput,
  CategoryOptionsInput,
  CreateCategoryInput,
  EnsureDefaultCategoriesInput,
  ListCategoriesInput,
  MergeCategoryInput,
  UpdateCategoryInput,
} from "./validators";

export const categoryRouter = router({
  getById: subscribedProcedure
    .input(CategoryIdInput)
    .query(async ({ input, ctx }) => {
      return await ctx.services.category.getById({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),

  getAll: subscribedProcedure
    .input(ListCategoriesInput)
    .query(async ({ input, ctx }) => {
      const { limit, offset, includeArchived, ...filters } = input;

      return await ctx.services.category.getAll({
        userId: ctx.session.user.id,
        includeArchived,
        limit,
        offset,
        ...filters,
      });
    }),

  // Unpaginated, for select inputs. See CLAUDE.md on pagination.
  options: subscribedProcedure
    .input(CategoryOptionsInput)
    .query(async ({ input, ctx }) => {
      return await ctx.services.category.getOptions({
        userId: ctx.session.user.id,
        type: input.type,
      });
    }),

  // The locale is an explicit input rather than `ctx.locale`: onboarding calls
  // this the moment the language is saved, before the request header has
  // caught up with the choice.
  ensureDefaults: subscribedProcedure
    .input(EnsureDefaultCategoriesInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.category.ensureDefaults({
        userId: ctx.session.user.id,
        locale: input.locale,
      });
    }),

  create: subscribedProcedure
    .input(CreateCategoryInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.category.create({
        userId: ctx.session.user.id,
        category: input,
      });
    }),

  update: subscribedProcedure
    .input(UpdateCategoryInput)
    .mutation(async ({ input, ctx }) => {
      const { id, ...patch } = input;

      return await ctx.services.category.update({
        id,
        userId: ctx.session.user.id,
        patch,
      });
    }),

  archive: subscribedProcedure
    .input(CategoryIdInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.category.archive({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),

  unarchive: subscribedProcedure
    .input(CategoryIdInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.category.unarchive({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),

  delete: subscribedProcedure
    .input(CategoryIdInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.category.delete({
        id: input.id,
        userId: ctx.session.user.id,
      });
    }),

  merge: subscribedProcedure
    .input(MergeCategoryInput)
    .mutation(async ({ input, ctx }) => {
      return await ctx.services.category.merge({
        ...input,
        userId: ctx.session.user.id,
      });
    }),
});
