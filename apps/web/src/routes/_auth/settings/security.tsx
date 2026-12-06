import SecuritySettingsPage from "@/modules/settings/pages/security-settings.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings/security")({
  component: SecuritySettingsPage,
});
