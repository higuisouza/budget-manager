import {
  fieldErrors,
  isFieldInvalid,
  useEnumLabels,
  useOnboardingPreferencesForm,
  useOnboardingPreferencesMutation,
  usePreferredCurrency,
} from "@budget-manager/client/react";
import { type Locale, LocaleLabelMap, LOCALES } from "@budget-manager/i18n";
import { useLocale, useTranslate } from "@budget-manager/i18n/react";
import { WalletCurrency } from "@budget-manager/schemas";
import { useSelector } from "@tanstack/react-form";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { SPACING } from "@/theme/tokens";

const LANGUAGE_ITEMS = LOCALES.map((locale) => ({
  label: LocaleLabelMap[locale],
  value: locale,
}));

export function OnboardingPreferencesStep({ onSaved }: { onSaved: () => void }) {
  const t = useTranslate();
  const labels = useEnumLabels();
  const locale = useLocale();
  const preferredCurrency = usePreferredCurrency();
  const saveMutation = useOnboardingPreferencesMutation();

  const currencyItems = Object.values(WalletCurrency).map((currency) => ({
    label: labels.currency(currency),
    value: currency,
  }));

  const form = useOnboardingPreferencesForm({
    defaultValues: { preferredLocale: locale, preferredCurrency },
    onSubmit: async (values) => {
      await saveMutation.mutateAsync(values);
      onSaved();
    },
  });

  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  return (
    <View style={{ gap: SPACING.xl }}>
      <FieldGroup>
        <form.Field name="preferredLocale">
          {(field) => (
            <Field
              label={t("onboarding.preferences.language")}
              errors={fieldErrors(field)}
            >
              <Select
                label={t("onboarding.preferences.language")}
                items={LANGUAGE_ITEMS}
                value={field.state.value}
                invalid={isFieldInvalid(field)}
                onValueChange={(value) => field.handleChange(value as Locale)}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="preferredCurrency">
          {(field) => (
            <Field
              label={t("onboarding.preferences.currency")}
              description={t("onboarding.preferences.currencyHint")}
              errors={fieldErrors(field)}
            >
              <Select
                label={t("onboarding.preferences.currency")}
                items={currencyItems}
                value={field.state.value}
                invalid={isFieldInvalid(field)}
                onValueChange={(value) =>
                  field.handleChange(value as WalletCurrency)
                }
              />
            </Field>
          )}
        </form.Field>
      </FieldGroup>

      <Button
        size="lg"
        label={
          isSubmitting ? t("common.saving") : t("onboarding.preferences.submit")
        }
        loading={isSubmitting}
        onPress={() => void form.handleSubmit()}
      />
    </View>
  );
}
