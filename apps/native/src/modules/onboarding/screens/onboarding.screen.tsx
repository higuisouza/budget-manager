import { useCompleteOnboardingMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KivoLogo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useColors } from "@/theme/theme-provider";
import { SPACING } from "@/theme/tokens";

import { OnboardingCardsStep } from "../components/onboarding-cards-step";
import { OnboardingCategoriesStep } from "../components/onboarding-categories-step";
import { OnboardingPreferencesStep } from "../components/onboarding-preferences-step";
import { OnboardingWalletsStep } from "../components/onboarding-wallets-step";

const STEP_COUNT = 4;

type OnboardingStep = 1 | 2 | 3 | 4;

export function OnboardingScreen() {
  const t = useTranslate();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<OnboardingStep>(1);
  const completeMutation = useCompleteOnboardingMutation();
  const isFinishing = completeMutation.isPending || completeMutation.isSuccess;

  const complete = () => completeMutation.mutate();

  const stepCopy = {
    1: {
      title: t("onboarding.preferences.title"),
      description: t("onboarding.preferences.description"),
    },
    2: {
      title: t("onboarding.wallets.title"),
      description: t("onboarding.wallets.description"),
    },
    3: {
      title: t("onboarding.cards.title"),
      description: t("onboarding.cards.description"),
    },
    4: {
      title: t("onboarding.categories.title"),
      description: t("onboarding.categories.description"),
    },
  }[step];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: SPACING.lg,
          paddingTop: insets.top + SPACING.xl,
          paddingBottom: insets.bottom + SPACING.xl,
          gap: SPACING.xl,
        }}
      >
        <View style={{ alignItems: "center" }}>
          <KivoLogo height={36} />
        </View>

        <View style={{ gap: SPACING.sm }}>
          <Text variant="eyebrow" tone="muted">
            {t("onboarding.step", { step, total: STEP_COUNT })}
          </Text>
          <Text variant="sheetTitle" accessibilityRole="header">
            {stepCopy.title}
          </Text>
          <Text variant="meta" tone="muted">
            {stepCopy.description}
          </Text>
        </View>

        {step === 1 && <OnboardingPreferencesStep onSaved={() => setStep(2)} />}
        {step === 2 && <OnboardingWalletsStep />}
        {step === 3 && <OnboardingCardsStep />}
        {step === 4 && <OnboardingCategoriesStep />}

        {step > 1 && (
          <View style={{ marginTop: "auto", gap: SPACING.sm }}>
            {step < STEP_COUNT ? (
              <>
                <Button
                  size="lg"
                  label={t("onboarding.continue")}
                  disabled={isFinishing}
                  onPress={() => setStep((step + 1) as OnboardingStep)}
                />
                <Button
                  variant="outline"
                  label={
                    isFinishing ? t("onboarding.finishing") : t("onboarding.skip")
                  }
                  loading={isFinishing}
                  onPress={complete}
                />
              </>
            ) : (
              <Button
                size="lg"
                label={
                  isFinishing ? t("onboarding.finishing") : t("onboarding.finish")
                }
                loading={isFinishing}
                onPress={complete}
              />
            )}
            <Button
              variant="ghost"
              label={t("onboarding.back")}
              disabled={isFinishing}
              onPress={() => setStep((step - 1) as OnboardingStep)}
            />
            <Text variant="meta" tone="muted" style={{ textAlign: "center" }}>
              {t("onboarding.skipHint")}
            </Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
