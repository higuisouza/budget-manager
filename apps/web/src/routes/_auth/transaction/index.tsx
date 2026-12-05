import { RouteError } from "@/components/route-error";
import ListTransactionsPage from "@/modules/transaction/pages/list-transactions.page";
import {
  filtersFromSearch,
  parseTransactionSearch,
  transactionSummaryQueryInput,
  transactionsQueryInput,
} from "@budget-manager/client";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/transaction/")({
  validateSearch: parseTransactionSearch,
  loader: async ({ context, location }) => {
    const deps = parseTransactionSearch(location.search);
    const filters = filtersFromSearch(deps);

    // The totals sit under the list on the same screen, so they are prefetched
    // with it rather than arriving after it and pushing the page down.
    await Promise.all([
      context.queryClient.ensureQueryData(
        context.trpc.transaction.getAll.queryOptions(
          transactionsQueryInput(filters, deps.page),
        ),
      ),
      context.queryClient.ensureQueryData(
        context.trpc.transaction.summary.queryOptions(
          transactionSummaryQueryInput(filters),
        ),
      ),
    ]);
  },
  component: RouteComponent,
  errorComponent: RouteError,
});

function RouteComponent() {
  return <ListTransactionsPage />;
}
