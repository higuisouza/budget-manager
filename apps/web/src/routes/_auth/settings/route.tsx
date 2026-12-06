import { RouteError } from "@/components/route-error";
import SettingsLayoutPage from "@/modules/settings/pages/settings-layout.page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings")({
  component: SettingsLayoutPage,
  errorComponent: RouteError,
});
