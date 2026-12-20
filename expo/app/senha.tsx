import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PasswordField } from "@/components/app/PasswordField";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

export default function ChangePasswordScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const { session, loading } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && !session) return <Redirect href="/entrar" />;

  async function save() {
    if (busy) return;
    if (!current) return setError("Informe sua senha atual.");
    if (next.length < 6) return setError("A nova senha deve ter pelo menos 6 caracteres.");
    if (next !== confirm) return setError("A nova senha e a confirmação não coincidem.");
    setBusy(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: next, current_password: current });
      if (updateError) {
        setError(
          updateError.message.toLowerCase().includes("password")
            ? "Senha atual incorreta, ou a nova senha não foi aceita."
            : "Não foi possível alterar a senha. Tente de novo.",
        );
        return;
      }
      toast.show({ message: "Senha alterada." });
      router.back();
    } catch {
      setError("Não foi possível alterar a senha. Confira sua conexão.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.margin, paddingBottom: insets.bottom + space.group }}
      >
        <View className="gap-inset" style={readable}>
          <PasswordField
            label="Senha atual"
            value={current}
            onChangeText={setCurrent}
            textContentType="password"
            autoComplete="current-password"
          />
          <PasswordField
            label="Nova senha"
            value={next}
            onChangeText={setNext}
            textContentType="newPassword"
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirmar nova senha"
            value={confirm}
            onChangeText={setConfirm}
            textContentType="newPassword"
            autoComplete="new-password"
          />
          {error ? (
            <Text accessibilityLiveRegion="polite" className="font-ubuntu text-[15px] leading-[21px] text-destructive">
              {error}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy }}
            onPress={() => void save()}
            className="mt-stack min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80"
          >
            {busy ? <ActivityIndicator color={colors.brandForeground} /> : null}
            <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">
              {busy ? "Salvando" : "Salvar nova senha"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
