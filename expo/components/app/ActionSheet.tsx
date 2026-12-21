import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

export interface SheetAction {
  label: string;
  destructive?: boolean;
  onPress: () => void;
}

/** A short list of actions for one item, rising from the bottom edge; tapping outside or Cancelar closes it. */
export function ActionSheet({
  title,
  actions,
  onClose,
}: {
  /** What the actions apply to; null keeps the sheet closed. */
  title: string | null;
  actions: SheetAction[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={title !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Fechar" onPress={onClose} className="flex-1 bg-black/40" />
      <View className="bg-background px-margin pt-inset" style={{ paddingBottom: insets.bottom + space.inset }}>
        <View style={readable} className="gap-item">
          {title ? (
            <Text numberOfLines={2} className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
              {title}
            </Text>
          ) : null}
          <View className="overflow-hidden rounded-card bg-card">
            {actions.map((action, index) => (
              <View key={action.label}>
                {index > 0 ? <View className="ml-inset h-hairline bg-foreground/10" /> : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onClose();
                    action.onPress();
                  }}
                  className="min-h-[52px] justify-center px-inset active:bg-secondary"
                >
                  <Text className={`font-ubuntu text-[17px] ${action.destructive ? "text-destructive" : "text-foreground"}`}>
                    {action.label}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            className="min-h-[52px] items-center justify-center rounded-card bg-card active:bg-secondary"
          >
            <Text className="font-ubuntu-medium text-[17px] text-primary">Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
