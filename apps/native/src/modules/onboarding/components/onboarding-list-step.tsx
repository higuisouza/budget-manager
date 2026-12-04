import { Feather } from "@expo/vector-icons";
import { View } from "react-native";

import { ListLoading } from "@/components/list-state";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useColors } from "@/theme/theme-provider";
import { SPACING } from "@/theme/tokens";

export function OnboardingListStep({
  isPending,
  isEmpty,
  emptyLabel,
  loadingLabel,
  createLabel,
  onCreate,
  children,
}: {
  isPending: boolean;
  isEmpty: boolean;
  emptyLabel: string;
  loadingLabel: string;
  createLabel: string;
  onCreate: () => void;
  children: React.ReactNode;
}) {
  const colors = useColors();

  return (
    <View style={{ gap: SPACING.lg }}>
      {isPending ? (
        <ListLoading label={loadingLabel} />
      ) : isEmpty ? (
        <Text variant="meta" tone="muted">
          {emptyLabel}
        </Text>
      ) : (
        children
      )}

      <Button
        variant="outline"
        label={createLabel}
        leading={<Feather name="plus" size={16} color={colors.foreground} />}
        onPress={onCreate}
      />
    </View>
  );
}
