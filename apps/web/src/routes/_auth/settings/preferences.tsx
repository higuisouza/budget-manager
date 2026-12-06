import PreferencesSettingsPage from "@/modules/settings/pages/preferences-settings.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings/preferences")({
  component: PreferencesSettingsPage,
});
