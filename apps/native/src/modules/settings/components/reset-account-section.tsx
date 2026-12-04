import { useResetAccountMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { authClient } from "@/lib/auth-client";
import { SettingsSection } from "@/modules/settings/components/settings-section";
import { clearWidgetSnapshot } from "@/modules/widget/bridge";
import { WIDGET_APP_GROUP, WIDGET_SNAPSHOT_KEY } from "@/modules/widget/snapshot";
import { SPACING } from "@/theme/tokens";

function matchesPhrase(typed: string, phrase: string) {
  return typed.trim().toLocaleUpperCase() === phrase.toLocaleUpperCase();
}

export function ResetAccountSection() {
  const t = useTranslate();
  const resetMutation = useResetAccountMutation();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const phrase = t("settings.reset.phrase");
  const label = t("settings.reset.confirmLabel", { phrase });
  const confirmed = matchesPhrase(typed, phrase);

  function handleOpenChange(next: boolean) {
    if (resetMutation.isPending) return;
    setTyped("");
    setOpen(next);
  }

  function handleConfirm() {
    if (!confirmed || resetMutation.isPending) return;

    resetMutation.mutate(undefined, {
      onSuccess: () => {
        setOpen(false);
        void clearWidgetSnapshot(WIDGET_APP_GROUP, WIDGET_SNAPSHOT_KEY).catch(
          () => undefined,
        );
        authClient.$store.notify("$sessionSignal");
      },
    });
  }

  return (
    <SettingsSection
      title={t("settings.reset.title")}
      description={t("settings.reset.description")}
      footer={
        <Button
          variant="destructive"
          label={t("settings.reset.open")}
          onPress={() => handleOpenChange(true)}
        />
      }
    >
      <Sheet
        open={open}
        onClose={() => handleOpenChange(false)}
        title={t("settings.reset.confirmTitle")}
        footer={
          <>
            <Button
              variant="outline"
              label={t("common.cancel")}
              disabled={resetMutation.isPending}
              onPress={() => handleOpenChange(false)}
              style={{ flex: 1 }}
            />
            <Button
              variant="destructive"
              label={
                resetMutation.isPending
                  ? t("settings.reset.submitting")
                  : t("settings.reset.submit")
              }
              loading={resetMutation.isPending}
              disabled={!confirmed}
              onPress={handleConfirm}
              style={{ flex: 1 }}
            />
          </>
        }
      >
        <View style={{ gap: SPACING.lg }}>
          <Text tone="muted">{t("settings.reset.confirmDescription")}</Text>
          <Field label={label}>
            <Input
              value={typed}
              accessibilityLabel={label}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              onChangeText={setTyped}
              onSubmitEditing={handleConfirm}
            />
          </Field>
        </View>
      </Sheet>
    </SettingsSection>
  );
}
