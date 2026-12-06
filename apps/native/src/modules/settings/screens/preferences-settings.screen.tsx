import { toPreferredCurrency, toPreferredLocale } from "@budget-manager/schemas";

import { AppearanceForm } from "@/modules/settings/components/appearance-form";
import { LanguageForm } from "@/modules/settings/components/language-form";
import { PreferencesForm } from "@/modules/settings/components/preferences-form";
import { SettingsScreen } from "@/modules/settings/components/settings-screen";

export function PreferencesSettingsScreen() {
  return (
    <SettingsScreen>
      {(session) => (
        <>
          <AppearanceForm />
          <LanguageForm
            preferredLocale={toPreferredLocale(session.user.preferredLocale)}
          />
          <PreferencesForm
            preferredCurrency={toPreferredCurrency(session.user.preferredCurrency)}
          />
        </>
      )}
    </SettingsScreen>
  );
}
