import DataSettingsPage from "@/modules/settings/pages/data-settings.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings/data")({
  component: DataSettingsPage,
});
