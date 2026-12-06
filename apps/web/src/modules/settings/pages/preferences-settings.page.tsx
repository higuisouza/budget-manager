import { authClient } from "@/lib/auth-client";
import {
  toPreferredCurrency,
  toPreferredLocale,
} from "@budget-manager/schemas";
import { AppearanceForm } from "../components/appearance-form";
import { LanguageForm } from "../components/language-form";
import { PreferencesForm } from "../components/preferences-form";

export default function PreferencesSettingsPage() {
  const { data: session } = authClient.useSession();

  if (!session) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      <AppearanceForm />
      <LanguageForm
        preferredLocale={toPreferredLocale(session.user.preferredLocale)}
      />
      <PreferencesForm
        preferredCurrency={toPreferredCurrency(session.user.preferredCurrency)}
      />
    </div>
  );
}
