import Constants from "expo-constants";
import { Image } from "expo-image";
import { Redirect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/app/Avatar";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { answer } from "@/lib/answer";
import { getMe, type GetMeOutput } from "@/lib/api.gen";
import { type Appearance, setAppearance, useAppearance } from "@/lib/appearance";
import { readable } from "@/lib/layout";
import { openSitePage } from "@/lib/links";
import { useNotificationPermission } from "@/lib/os/notifications";
import { forgetPushDevice, usePushStatus } from "@/lib/push";
import { signOut, useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: "system", label: "Automático" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const appearance = useAppearance();
  const { session, loading } = useSession();
  const [me, setMe] = useState<GetMeOutput | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let active = true;
    getMe()
      .then((next) => {
        if (active) setMe(answer(next));
      })
      .catch(() => undefined); // the e-mail and the actions below still work without the profile
    return () => {
      active = false;
    };
  }, []);

  if (!loading && !session) return <Redirect href="/entrar" />;

  const email = session?.user.email ?? "";
  const name = me?.fullName ?? "";

  async function openPage(page: "privacyUrl" | "termsUrl") {
    if (!(await openSitePage(page))) toast.show({ message: "Não foi possível abrir a página agora." });
  }

  async function leave() {
    if (leaving) return;
    setLeaving(true);
    await forgetPushDevice().catch(() => undefined);
    await signOut().catch(() => undefined);
    router.replace("/entrar");
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.margin, paddingBottom: insets.bottom + space.group }}
    >
      <View style={readable}>
        <View className="flex-row items-center gap-inset">
          <Avatar name={name || email} url={me?.avatarUrl ?? null} size={72} />
          <View className="flex-1">
            {me ? (
              <Text className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">{name}</Text>
            ) : (
              <View className="h-[24px] w-[160px] rounded-control bg-muted" />
            )}
            {me ? (
              <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                {me.isAdmin ? "Coordenação" : me.className ? `Líder da sala ${me.className}` : "Líder de Sala"}
              </Text>
            ) : null}
            {email ? (
              <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">{email}</Text>
            ) : null}
          </View>
        </View>

        <View className="mt-group overflow-hidden rounded-card bg-card">
          <Row icon="lock" label="Alterar senha" onPress={() => router.push("/senha")} />
          <Divider />
          <Row icon="shield" label="Política de privacidade" onPress={() => void openPage("privacyUrl")} />
          <Divider />
          <Row icon="doc.text" label="Termos de uso" onPress={() => void openPage("termsUrl")} />
        </View>

        <NotificationsCard />

        <View className="mt-group rounded-card bg-card p-inset">
          <Text className="font-ubuntu-medium text-[17px] text-foreground">Aparência</Text>
          <View accessibilityRole="radiogroup" className="mt-item flex-row gap-inline rounded-control bg-secondary p-inline">
            {APPEARANCES.map((option) => {
              const selected = option.value === appearance;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  aria-checked={selected}
                  accessibilityLabel={option.label}
                  onPress={() => setAppearance(option.value)}
                  className={cn(
                    "min-h-[44px] flex-1 items-center justify-center rounded-control px-inline active:opacity-70",
                    selected && "bg-primary",
                  )}
                >
                  <Text
                    className={cn(
                      "font-ubuntu-medium text-[15px]",
                      selected ? "text-primary-foreground" : "text-foreground",
                    )}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="mt-group overflow-hidden rounded-card bg-card">
          <Pressable
            accessibilityRole="button"
            onPress={() => void leave()}
            className="min-h-[52px] flex-row items-center gap-item px-inset active:bg-secondary"
          >
            <SymbolView
              {...symbolProps("rectangle.portrait.and.arrow.right")}
              size={22}
              tintColor={colors.destructive}
            />
            <Text className="flex-1 font-ubuntu text-[17px] text-destructive">{leaving ? "Saindo" : "Sair"}</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/excluir-conta")}
          className="mt-group min-h-[44px] items-center justify-center active:opacity-60"
        >
          <Text className="font-ubuntu text-[15px] text-muted-foreground underline">Excluir minha conta</Text>
        </Pressable>

        <View className="mt-pause items-center gap-stack">
          <Image
            source={require("../assets/born-to-lead-white.png")}
            contentFit="contain"
            tintColor={colors.mutedForeground}
            accessibilityLabel="Born to Lead"
            style={{ height: 16, width: 110 }}
          />
          <Text className="text-center font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
            Formando Líderes Educação e Tecnologia LTDA{"\n"}CNPJ 68.002.639/0001-40 · versão{" "}
            {Constants.expoConfig?.version ?? "1.0.0"}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

/** Notifications: turn them on here, or see why they are off. */
function NotificationsCard() {
  const colors = useThemeColors();
  const permission = useNotificationPermission();
  const push = usePushStatus();
  const web = Platform.OS === "web";

  const view = web
    ? { detail: "Disponíveis no aplicativo instalado no celular.", action: null }
    : permission.state === "denied"
      ? { detail: "Desativadas. Ative nos ajustes do celular para receber avisos, aulas e lembretes.", action: "Abrir ajustes" }
      : permission.allowed
        ? push === "unavailable"
          ? { detail: "Lembretes do Clima de Turma ativos. Os demais avisos chegam após atualizar o aplicativo.", action: "Abrir ajustes" }
          : { detail: "Ativadas: avisos, artigos, videoaulas, transmissões, Fórum e Clima de Turma.", action: "Abrir ajustes" }
        : { detail: "Receba avisos, artigos, videoaulas, transmissões, tópicos do Fórum e o lembrete do Clima de Turma.", action: "Ativar" };

  function act() {
    if (permission.state === "denied" || permission.allowed) void permission.openSettings();
    else void permission.ask();
  }

  return (
    <View className="mt-group rounded-card bg-card p-inset">
      <View className="flex-row items-center gap-item">
        <SymbolView {...symbolProps(permission.allowed ? "bell.badge" : "bell")} size={22} tintColor={colors.primary} />
        <Text className="flex-1 font-ubuntu-medium text-[17px] text-foreground">Notificações</Text>
      </View>
      <Text className="mt-stack font-ubuntu text-[15px] leading-[21px] text-muted-foreground">{view.detail}</Text>
      {view.action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${view.action} notificações`}
          onPress={act}
          className={cn(
            "mt-item min-h-[44px] items-center justify-center rounded-control px-inset active:opacity-70",
            permission.allowed || permission.state === "denied" ? "bg-secondary" : "bg-primary",
          )}
        >
          <Text
            className={cn(
              "font-ubuntu-medium text-[15px]",
              permission.allowed || permission.state === "denied" ? "text-foreground" : "text-primary-foreground",
            )}
          >
            {view.action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Divider() {
  return <View className="ml-[50px] h-hairline bg-foreground/10" />;
}

function Row({ icon, label, onPress }: { icon: "lock" | "shield" | "doc.text"; label: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[52px] flex-row items-center gap-item px-inset active:bg-secondary"
    >
      <SymbolView {...symbolProps(icon)} size={22} tintColor={colors.primary} />
      <Text className="flex-1 font-ubuntu text-[17px] text-foreground">{label}</Text>
      <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
    </Pressable>
  );
}
