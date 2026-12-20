import { SymbolView } from "expo-symbols";
import { useState, type Ref } from "react";
import { Pressable, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

interface PasswordFieldProps extends Omit<TextInputProps, "secureTextEntry"> {
  label: string;
  ref?: Ref<TextInputInstance>;
}

export function PasswordField({ label, ref, ...props }: PasswordFieldProps) {
  const colors = useThemeColors();
  const [visible, setVisible] = useState(false);
  return (
    <View className="gap-stack">
      <Text className="font-ubuntu-medium text-[15px] text-foreground">{label}</Text>
      <View className="min-h-[48px] flex-row items-center rounded-control bg-input pl-inset">
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor={colors.mutedForeground}
          className="min-h-[48px] flex-1 py-3 font-ubuntu text-[17px] text-foreground"
          {...props}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          onPress={() => setVisible((value) => !value)}
          className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
        >
          <SymbolView
            {...(visible ? symbolProps("eye.slash") : symbolProps("eye", { android: "visibility" }))}
            size={22}
            tintColor={colors.mutedForeground}
          />
        </Pressable>
      </View>
    </View>
  );
}
