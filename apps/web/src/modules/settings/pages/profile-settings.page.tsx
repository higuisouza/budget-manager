import { authClient } from "@/lib/auth-client";
import { ProfileForm } from "../components/profile-form";

export default function ProfileSettingsPage() {
  const { data: session } = authClient.useSession();

  if (!session) {
    return null;
  }

  return <ProfileForm name={session.user.name} email={session.user.email} />;
}
