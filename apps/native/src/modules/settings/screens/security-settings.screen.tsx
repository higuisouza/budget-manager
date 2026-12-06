import { PasswordForm } from "@/modules/settings/components/password-form";
import { SettingsScreen } from "@/modules/settings/components/settings-screen";

export function SecuritySettingsScreen() {
  return <SettingsScreen>{() => <PasswordForm />}</SettingsScreen>;
}
