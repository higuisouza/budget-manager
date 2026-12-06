import { useTranslate } from "@budget-manager/i18n/react";
import * as Clipboard from "expo-clipboard";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { getServerUrl } from "@/lib/server-url";
import { toast } from "@/lib/toast";
import { SettingsSection } from "@/modules/settings/components/settings-section";
import { useColors } from "@/theme/theme-provider";
import { RADIUS, SPACING } from "@/theme/tokens";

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

export function ConnectGuideSection() {
  const t = useTranslate();
  const colors = useColors();
  const url = new URL("/api/mcp", getServerUrl()).toString();

  async function copy() {
    await Clipboard.setStringAsync(url);
    toast.success(t("connectedApps.guide.copied"));
  }

  return (
    <SettingsSection
      title={t("connectedApps.guide.title")}
      description={t("connectedApps.guide.description")}
    >
      <View style={{ gap: SPACING.sm }}>
        <Text variant="bodyMedium">{t("connectedApps.guide.serverUrl")}</Text>
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: RADIUS.md,
            padding: SPACING.md,
          }}
        >
          <Text selectable style={{ fontFamily: "monospace" }}>
            {url}
          </Text>
        </View>
        <Button
          variant="outline"
          label={t("connectedApps.guide.copy")}
          onPress={() => void copy()}
        />
      </View>

      <View style={{ gap: SPACING.md }}>
        {GUIDES.map((guide) => (
          <View key={guide.key} style={{ gap: 2 }}>
            <Text variant="bodySemibold">{t(guide.title)}</Text>
            <Text variant="meta" tone="secondary">
              {t(guide.steps)}
            </Text>
          </View>
        ))}
      </View>

      <Text variant="meta" tone="muted">
        {t("connectedApps.guide.compatibility")}
      </Text>
    </SettingsSection>
  );
}
