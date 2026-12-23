import type { ErrorBoundaryProps } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { forgetPushDevice } from "@/lib/push";
import { signOut } from "@/lib/supabase-auth";

/**
 * Shown in place of the app when a screen fails to draw, so the app stays open instead of closing. Signing out
 * is offered because a failure tied to the account would otherwise return every time the app opens.
 */
export function AppError({ retry }: ErrorBoundaryProps) {
  const [leaving, setLeaving] = useState(false);

  async function leave() {
    if (leaving) return;
    setLeaving(true);
    await forgetPushDevice().catch(() => undefined);
    await signOut().catch(() => undefined);
    await retry();
  }

  return (
    <View className="flex-1 items-center justify-center bg-background px-[32px]">
      <View className="w-full max-w-[360px] gap-[12px]">
        <Text accessibilityRole="header" className="text-center font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
          Algo não saiu como esperado
        </Text>
        <Text className="text-center font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
          O aplicativo não conseguiu mostrar esta tela. Tente de novo em instantes.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void retry()}
          className="mt-[12px] min-h-[48px] items-center justify-center rounded-control bg-brand px-[16px] active:opacity-80"
        >
          <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">Tentar de novo</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: leaving }}
          onPress={() => void leave()}
          className="min-h-[44px] items-center justify-center active:opacity-60"
        >
          <Text className="font-ubuntu-medium text-[15px] text-primary">Sair da conta</Text>
        </Pressable>
      </View>
    </View>
  );
}
