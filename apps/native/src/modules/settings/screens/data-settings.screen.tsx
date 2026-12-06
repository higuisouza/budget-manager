import { ResetAccountSection } from "@/modules/settings/components/reset-account-section";
import { SettingsScreen } from "@/modules/settings/components/settings-screen";

export function DataSettingsScreen() {
  return <SettingsScreen>{() => <ResetAccountSection />}</SettingsScreen>;
}
