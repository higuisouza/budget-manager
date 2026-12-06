import ConnectedAppsSettingsPage from "@/modules/settings/pages/connected-apps-settings.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings/connected-apps")({
  component: ConnectedAppsSettingsPage,
});
