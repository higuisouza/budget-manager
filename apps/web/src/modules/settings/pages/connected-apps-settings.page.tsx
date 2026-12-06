import { ConnectGuideSection } from "@/modules/connected-apps/components/connect-guide-section";
import { ConnectedAppsSection } from "@/modules/connected-apps/components/connected-apps-section";

export default function ConnectedAppsSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <ConnectedAppsSection />
      <ConnectGuideSection />
    </div>
  );
}
