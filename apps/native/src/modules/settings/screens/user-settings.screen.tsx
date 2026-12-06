import { useTranslate } from "@budget-manager/i18n/react";

import { Button } from "@/components/ui/button";
import { useGuardedSignOut } from "@/hooks/use-guarded-sign-out";
import { SettingsNav } from "@/modules/settings/components/settings-nav";
import { SettingsScreen } from "@/modules/settings/components/settings-screen";

export function UserSettingsScreen() {
  const t = useTranslate();
  const signOut = useGuardedSignOut();

  return (
    <SettingsScreen>
      {() => (
        <>
          <SettingsNav />
          <Button
            variant="destructive"
            label={t("nav.signOut")}
            onPress={signOut.request}
          />
          {signOut.sheet}
        </>
      )}
    </SettingsScreen>
  );
}
