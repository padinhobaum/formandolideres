import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionSheet } from "@/components/app/ActionSheet";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, deleteAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { forgetPushDevice } from "@/lib/push";
import { signOut } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

const CONSEQUENCES = [
  "Você não poderá mais entrar no aplicativo nem no portal com esta conta.",
  "Seu nome, sua foto e sua sala são apagados do perfil.",
  "Suas respostas do Clima de Turma, publicações e comentários continuam disponíveis para a coordenação, sem o seu nome.",
  "Seus pontos, conquistas e conversas com a LíderAI são apagados.",
];

export default function DeleteAccountScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function remove() {
    if (deleting) return;
    setDeleting(true);
    setFailure(null);
    try {
      await deleteAccount({ confirm: "EXCLUIR" });
      await forgetPushDevice().catch(() => undefined);
      await signOut().catch(() => undefined);
      toast.show({ message: "Sua conta foi excluída." });
      router.replace("/entrar");
    } catch (cause) {
      setFailure(
        cause instanceof ApiError && cause.status === 403
          ? "Contas da coordenação são gerenciadas pelo painel administrativo e não podem ser excluídas aqui."
          : "Não foi possível excluir a conta agora. Nada foi apagado: tente de novo.",
      );
      setDeleting(false);
    }
  }

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
      >
        <View style={readable}>
          <Text accessibilityRole="header" className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
            Excluir a conta é definitivo
          </Text>
          <View className="mt-inset gap-item">
            {CONSEQUENCES.map((line) => (
              <Text key={line} className="font-ubuntu text-[17px] leading-[24px] text-foreground">
                • {line}
              </Text>
            ))}
          </View>
          {failure ? (
            <Text accessibilityLiveRegion="polite" className="mt-inset font-ubuntu text-[15px] leading-[21px] text-destructive">
              {failure}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: deleting }}
            onPress={() => setAsking(true)}
            className="mt-group min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-destructive px-inset active:opacity-80"
          >
            {deleting ? <ActivityIndicator color={colors.destructiveForeground} /> : null}
            <Text className="font-ubuntu-medium text-[17px] text-destructive-foreground">
              {deleting ? "Excluindo" : "Excluir minha conta"}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            className="mt-item min-h-[48px] items-center justify-center rounded-control active:opacity-60"
          >
            <Text className="font-ubuntu-medium text-[17px] text-primary">Manter minha conta</Text>
          </Pressable>
        </View>
      </ScrollView>
      <ActionSheet
        title={asking ? "Excluir sua conta para sempre? Não é possível desfazer." : null}
        actions={[{ label: "Excluir minha conta", destructive: true, onPress: () => void remove() }]}
        onClose={() => setAsking(false)}
      />
    </>
  );
}
