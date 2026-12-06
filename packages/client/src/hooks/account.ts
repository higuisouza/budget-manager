import { t } from "@budget-manager/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api, authActions, outbox } from "../runtime";
import { useApiMutation } from "../use-api-mutation";

export function useResetAccountMutation() {
  const auth = authActions();
  const queryClient = useQueryClient();
  const reset = useMutation({
    ...api().account.reset.mutationOptions(),
    meta: { suppressErrorToast: true },
  });

  return useApiMutation<void, void>({
    mutationFn: async () => {
      await reset.mutateAsync();
      await auth.refreshSession();
    },
    successMessage: t("settings.reset.done"),
    onSuccess: () => {
      auth.onSessionChanged?.();
      queryClient.clear();
      void outbox()?.clear();
    },
  });
}
