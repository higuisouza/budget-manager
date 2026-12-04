import { protectedProcedure, router } from "../../index";

export const accountRouter = router({
  reset: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.services.account.reset({ userId: ctx.session.user.id });
  }),
});
