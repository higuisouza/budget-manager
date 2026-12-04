import { useTranslate } from "@budget-manager/i18n/react";
import { toPreferredCurrency, toPreferredLocale } from "@budget-manager/schemas";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Screen } from "@/components/ui/screen";
import { SkeletonList } from "@/components/ui/skeleton";
import { useGuardedSignOut } from "@/hooks/use-guarded-sign-out";
import { authClient } from "@/lib/auth-client";
import { AppearanceForm } from "@/modules/settings/components/appearance-form";
import { LanguageForm } from "@/modules/settings/components/language-form";
import { PasswordForm } from "@/modules/settings/components/password-form";
import { PreferencesForm } from "@/modules/settings/components/preferences-form";
import { ProfileForm } from "@/modules/settings/components/profile-form";
import { ResetAccountSection } from "@/modules/settings/components/reset-account-section";
import { SPACING } from "@/theme/tokens";

export function UserSettingsScreen() {
  const t = useTranslate();
  const { data: session, isPending } = authClient.useSession();
  const signOut = useGuardedSignOut();

  return (
    <Screen>
      {/* No page title: the screen is named by the bar above it — `PushedHeader`
          on a pushed screen, the tab bar on a tab. Repeating it costs a 32px row at
          the top of a phone and says nothing the reader cannot already see. */}

      {isPending ? (
        <SkeletonList label={t("settings.loading")} count={5} height={140} />
      ) : session ? (
        <View style={{ gap: SPACING.lg }}>
          <ProfileForm name={session.user.name} email={session.user.email} />
          <PasswordForm />
          <AppearanceForm />
          <LanguageForm
            preferredLocale={toPreferredLocale(session.user.preferredLocale)}
          />
          <PreferencesForm
            preferredCurrency={toPreferredCurrency(session.user.preferredCurrency)}
          />
          <ResetAccountSection />
          <Button
            variant="destructive"
            label={t("nav.signOut")}
            onPress={signOut.request}
          />
          {signOut.sheet}
        </View>
      ) : (
        <Empty
          title={t("auth.sessionExpired")}
          description={t("auth.signInAgainToManageSettings")}
        />
      )}
    </Screen>
  );
}
