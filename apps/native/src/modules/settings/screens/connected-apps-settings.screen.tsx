import { ConnectGuideSection } from "@/modules/connected-apps/components/connect-guide-section";
import { ConnectedAppsSection } from "@/modules/connected-apps/components/connected-apps-section";
import { SettingsScreen } from "@/modules/settings/components/settings-screen";

export function ConnectedAppsSettingsScreen() {
  return (
    <SettingsScreen>
      {() => (
        <>
          <ConnectedAppsSection />
          <ConnectGuideSection />
        </>
      )}
    </SettingsScreen>
  );
}
