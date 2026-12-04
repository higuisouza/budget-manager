import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { Input } from "@budget-manager/ui/components/input";
import { Label } from "@budget-manager/ui/components/label";
import { env } from "@budget-manager/env/web";
import { useId } from "react";
import { toast } from "sonner";

import { getServerUrl } from "@/lib/server-url";
import { SettingsSection } from "@/modules/settings/components/settings-section";

const GUIDES = [
  {
    key: "claude",
    title: "connectedApps.guide.claude.title",
    steps: "connectedApps.guide.claude.steps",
  },
  {
    key: "chatgpt",
    title: "connectedApps.guide.chatgpt.title",
    steps: "connectedApps.guide.chatgpt.steps",
  },
  {
    key: "other",
    title: "connectedApps.guide.other.title",
    steps: "connectedApps.guide.other.steps",
  },
] as const;

export function mcpServerUrl() {
  return new URL("/api/mcp", getServerUrl(env.VITE_SERVER_URL)).toString();
}

export function ConnectGuideSection() {
  const t = useTranslate();
  const urlId = useId();
  const url = mcpServerUrl();

  async function copy() {
    await navigator.clipboard.writeText(url);
    toast.success(t("connectedApps.guide.copied"));
  }

  return (
    <SettingsSection
      title={t("connectedApps.guide.title")}
      description={t("connectedApps.guide.description")}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={urlId}>{t("connectedApps.guide.serverUrl")}</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={urlId}
            readOnly
            value={url}
            className="font-mono"
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button type="button" variant="outline" onClick={() => void copy()}>
            {t("connectedApps.guide.copy")}
          </Button>
        </div>
      </div>

      <ol className="mt-6 flex flex-col gap-4">
        {GUIDES.map((guide) => (
          <li key={guide.key}>
            <p className="font-semibold">{t(guide.title)}</p>
            <p className="text-sm text-content-secondary">{t(guide.steps)}</p>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-sm text-muted-foreground">
        {t("connectedApps.guide.compatibility")}
      </p>
    </SettingsSection>
  );
}
