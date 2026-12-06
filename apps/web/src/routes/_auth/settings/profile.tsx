import ProfileSettingsPage from "@/modules/settings/pages/profile-settings.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings/profile")({
  component: ProfileSettingsPage,
});
