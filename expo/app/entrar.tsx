import { Image } from "expo-image";
import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PasswordField } from "@/components/app/PasswordField";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { readable } from "@/lib/layout";
import { links, openSitePage } from "@/lib/links";
import { signIn, useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const { session, loading } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && session) return <Redirect href="/" />;

  const address = email.trim().toLowerCase();

  async function submit() {
    if (busy) return;
    if (!address || !password) {
      setError("Informe seu e-mail e sua senha.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(address, password);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.toLowerCase() : "";
      setError(
        message.includes("invalid login") || message.includes("credentials")
          ? "E-mail ou senha incorretos."
          : "Não foi possível entrar agora. Confira sua conexão e tente de novo.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (resetting) return;
    if (!address) {
      setError("Informe seu e-mail acima para receber o link de nova senha.");
      return;
    }
    setResetting(true);
    setError(null);
    try {
      const { resetPasswordUrl } = await links();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: resetPasswordUrl,
      });
      if (resetError) throw resetError;
      toast.show({ message: "Enviamos um link de nova senha para o seu e-mail." });
    } catch {
      setError("Não foi possível enviar o link de nova senha. Tente de novo em instantes.");
    } finally {
      setResetting(false);
    }
  }

  async function openPage(page: "privacyUrl" | "termsUrl") {
    if (!(await openSitePage(page))) {
      toast.show({ message: "Não foi possível abrir a página. Tente de novo em instantes." });
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + space.group }}
      >
        <View className="bg-brand px-margin pb-group" style={{ paddingTop: insets.top + space.pause }}>
          <View style={readable}>
            <Image
              source={require("../assets/logo-white.png")}
              contentFit="contain"
              accessibilityLabel="Formando Líderes"
              style={{ width: 150, aspectRatio: 1920 / 592 }}
            />
            <Text className="mt-group font-ubuntu-bold text-[28px] leading-[34px] text-brand-foreground">
              Entrar
            </Text>
            <Text className="mt-stack font-ubuntu text-[15px] leading-[21px] text-brand-foreground/80">
              Use o mesmo e-mail e a mesma senha da plataforma.
            </Text>
          </View>
        </View>

        <View className="gap-inset px-margin pt-group" style={readable}>
          <View className="gap-stack">
            <Text className="font-ubuntu-medium text-[15px] text-foreground">E-mail</Text>
            <TextInput
              accessibilityLabel="E-mail"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              textContentType="username"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              placeholder="voce@escola.com.br"
              placeholderTextColor={colors.mutedForeground}
              className="min-h-[48px] rounded-control bg-input px-inset py-3 font-ubuntu text-[17px] text-foreground"
            />
          </View>

          <PasswordField
            ref={passwordRef}
            label="Senha"
            value={password}
            onChangeText={setPassword}
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
          />

          {error ? (
            <Text accessibilityLiveRegion="polite" className="font-ubuntu text-[15px] leading-[21px] text-destructive">
              {error}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy }}
            onPress={() => void submit()}
            className="mt-stack min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80"
          >
            {busy ? <ActivityIndicator color={colors.brandForeground} /> : null}
            <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">
              {busy ? "Entrando" : "Entrar"}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => void resetPassword()}
            className="min-h-[44px] items-center justify-center active:opacity-60"
          >
            <Text className="font-ubuntu-medium text-[15px] text-primary">
              {resetting ? "Enviando link" : "Esqueci minha senha"}
            </Text>
          </Pressable>

          <View className="mt-stack items-center">
            <Text className="text-center font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
              Ao entrar, você concorda com os termos e com o tratamento dos seus dados.
            </Text>
            <View className="flex-row flex-wrap items-center justify-center gap-x-inset">
              <Pressable
                accessibilityRole="link"
                onPress={() => void openPage("privacyUrl")}
                className="min-h-[44px] justify-center active:opacity-60"
              >
                <Text className="font-ubuntu-medium text-[14px] text-primary underline">
                  Política de privacidade
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                onPress={() => void openPage("termsUrl")}
                className="min-h-[44px] justify-center active:opacity-60"
              >
                <Text className="font-ubuntu-medium text-[14px] text-primary underline">Termos de uso</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
