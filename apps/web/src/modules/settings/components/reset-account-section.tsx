import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@budget-manager/ui/components/alert-dialog";
import { Button } from "@budget-manager/ui/components/button";
import { Field, FieldLabel } from "@budget-manager/ui/components/field";
import { Input } from "@budget-manager/ui/components/input";
import { useTranslate } from "@budget-manager/i18n/react";
import { useResetAccountMutation } from "@budget-manager/client/react";
import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { SettingsSection } from "./settings-section";

function matchesPhrase(typed: string, phrase: string) {
  return typed.trim().toLocaleUpperCase() === phrase.toLocaleUpperCase();
}

export function ResetAccountSection() {
  const t = useTranslate();
  const navigate = useNavigate();
  const inputId = useId();
  const resetMutation = useResetAccountMutation();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const phrase = t("settings.reset.phrase");
  const confirmed = matchesPhrase(typed, phrase);

  function handleOpenChange(next: boolean) {
    if (resetMutation.isPending) return;
    setTyped("");
    setOpen(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || resetMutation.isPending) return;

    resetMutation.mutate(undefined, {
      onSuccess: () => {
        setOpen(false);
        void navigate({ to: "/onboarding" });
      },
    });
  }

  return (
    <SettingsSection
      title={t("settings.reset.title")}
      description={t("settings.reset.description")}
      footer={
        <>
          <Button variant="destructive" onClick={() => handleOpenChange(true)}>
            {t("settings.reset.open")}
          </Button>
          <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogContent>
              <form onSubmit={handleSubmit} className="contents">
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {t("settings.reset.confirmTitle")}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("settings.reset.confirmDescription")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Field>
                  <FieldLabel htmlFor={inputId}>
                    {t("settings.reset.confirmLabel", { phrase })}
                  </FieldLabel>
                  <Input
                    id={inputId}
                    value={typed}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    onChange={(event) => setTyped(event.target.value)}
                  />
                </Field>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={resetMutation.isPending}>
                    {t("common.cancel")}
                  </AlertDialogCancel>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={!confirmed || resetMutation.isPending}
                  >
                    {resetMutation.isPending
                      ? t("settings.reset.submitting")
                      : t("settings.reset.submit")}
                  </Button>
                </AlertDialogFooter>
              </form>
            </AlertDialogContent>
          </AlertDialog>
        </>
      }
    />
  );
}
