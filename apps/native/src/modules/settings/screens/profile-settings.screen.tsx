import { ProfileForm } from "@/modules/settings/components/profile-form";
import { SettingsScreen } from "@/modules/settings/components/settings-screen";

export function ProfileSettingsScreen() {
  return (
    <SettingsScreen>
      {(session) => (
        <ProfileForm name={session.user.name} email={session.user.email} />
      )}
    </SettingsScreen>
  );
}
