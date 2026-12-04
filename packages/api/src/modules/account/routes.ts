import { subscribedProcedure, router } from "../../index";

export const accountRouter = router({
  reset: subscribedProcedure.mutation(async ({ ctx }) => {
    await ctx.services.account.reset({ userId: ctx.session.user.id });
  }),
});
