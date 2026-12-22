import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { LoadError } from "@/lib/useLoad";

/** The shape of a list while it loads: a few rows of grey blocks. */
export function ListSkeleton({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <View accessibilityLabel={label} className="gap-inset">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} className="gap-stack">
          <View className="h-[18px] w-3/4 rounded-control bg-muted" />
          <View className="h-[14px] w-full rounded-control bg-muted" />
          <View className="h-[14px] w-1/2 rounded-control bg-muted" />
        </View>
      ))}
    </View>
  );
}

/** A failed read, in plain words, with a way to try again. `what` names the thing, such as "o Mural". */
export function LoadFailed({ error, what, onRetry }: { error: LoadError; what: string; onRetry: () => void }) {
  return (
    <View className="gap-item">
      <Text className="font-ubuntu text-[17px] leading-[24px] text-foreground">
        {error === "unavailable"
          ? `Não é possível mostrar ${what} nesta visualização.`
          : error === "server"
            ? `Não foi possível carregar ${what}. A plataforma não respondeu como esperado; tente de novo em instantes.`
            : `Não foi possível carregar ${what}. Confira sua conexão.`}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        className="min-h-[48px] items-center justify-center rounded-control bg-primary/15 px-inset active:opacity-70"
      >
        <Text className="font-ubuntu-medium text-[17px] text-primary">Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

export function EmptyNote({ children }: { children: string }) {
  return <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">{children}</Text>;
}

/** The large title at the top of a tab. */
export function ScreenTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="font-ubuntu-bold text-[28px] leading-[34px] text-foreground">
      {children}
    </Text>
  );
}
