import { useTranslate } from "@budget-manager/i18n/react";
import { View } from "react-native";

import { Empty } from "@/components/ui/empty";
import { Screen } from "@/components/ui/screen";
import { SkeletonList } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { SPACING } from "@/theme/tokens";

type Session = NonNullable<ReturnType<typeof authClient.useSession>["data"]>;

export function SettingsScreen({
  children,
}: {
  children: (session: Session) => React.ReactNode;
}) {
  const t = useTranslate();
  const { data: session, isPending } = authClient.useSession();

  return (
    <Screen>
      {isPending ? (
        <SkeletonList label={t("settings.loading")} count={2} height={140} />
      ) : session ? (
        <View style={{ gap: SPACING.lg }}>{children(session)}</View>
      ) : (
        <Empty
          title={t("auth.sessionExpired")}
          description={t("auth.signInAgainToManageSettings")}
        />
      )}
    </Screen>
  );
}
