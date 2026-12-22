import { Redirect, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  Text as RNText,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  ApiError,
  getClimate,
  submitClimate,
  type GetClimateOutput,
 
} from "@/lib/api.gen";
import { answer } from "@/lib/answer";
import { MOODS, moodFor, weekRangeLabel } from "@/lib/climate";
import { success, tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";
import { type LoadError, loadError as whyLoadFailed } from "@/lib/useLoad";
import { cn } from "@/lib/utils";

type Answer = GetClimateOutput["history"][number];

const COMMENT_LIMIT = 500;

export default function ClimateScreen() {
  const { session, loading: sessionLoading } = useSession();
  if (sessionLoading) return <View className="flex-1 bg-background" />;
  if (!session) return <Redirect href="/entrar" />;
  return <Climate />;
}

function Climate() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const [climate, setClimate] = useState<GetClimateOutput | null>(null);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setClimate(answer(await getClimate()));
      setLoadError(null);
    } catch (cause) {
      setLoadError(whyLoadFailed(cause));
    }
  }, []);

  // Asked again whenever the screen comes back into view, so a new week or an answer sent on the website shows.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function send() {
    if (sending || selected === null) return;
    setSending(true);
    setSendError(null);
    try {
      const text = comment.trim();
      const answer = await submitClimate(text ? { moodScore: selected, comment: text } : { moodScore: selected });
      setClimate((current) => (current ? { ...current, current: answer } : current));
      setSelected(null);
      setComment("");
      success();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        toast.show({ message: "Você já respondeu nesta semana." });
        await load();
      } else if (cause instanceof ApiError && cause.status === 422) {
        setSendError("Sua sala não está definida no perfil. Fale com a coordenação.");
      } else {
        setSendError("Não foi possível enviar agora. Sua resposta continua aqui: tente de novo.");
      }
    } finally {
      setSending(false);
    }
  }

  const selectedMood = selected === null ? null : moodFor(selected);

  const header = (
    <View>
      <View className="px-margin pt-inset" style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}>
        {climate ? (
          <>
            <Text className="font-ubuntu-medium text-[13px] text-muted-foreground">
              Clima de Turma · semana de {weekRangeLabel(climate.weekStart)}
            </Text>

            {climate.current ? (
              <View className="mt-item rounded-card border-hairline border-foreground/10 bg-card p-inset">
                <View className="flex-row items-center gap-inset">
                  <RNText style={{ fontSize: 48, lineHeight: 58 }}>{moodFor(climate.current.moodScore).emoji}</RNText>
                  <View className="flex-1">
                    <Text className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
                      Parabéns por colaborar!
                    </Text>
                    <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                      Você marcou {moodFor(climate.current.moodScore).label} nesta semana.
                    </Text>
                  </View>
                </View>
                {climate.current.comment ? (
                  <Text className="mt-item font-ubuntu text-[15px] leading-[21px] text-foreground">
                    “{climate.current.comment}”
                  </Text>
                ) : null}
                <Text className="mt-item font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
                  A próxima resposta abre na segunda-feira.
                </Text>
              </View>
            ) : climate.blocked ? (
              <Text className="mt-item font-ubuntu text-[17px] leading-[24px] text-foreground">
                {climate.blocked === "admin"
                  ? "O Clima de Turma é respondido pelos Líderes de Sala. As respostas das turmas ficam no painel da coordenação."
                  : "Sua sala ainda não está definida no perfil. Fale com a coordenação para responder ao Clima de Turma."}
              </Text>
            ) : (
              <View className="mt-item">
                <Text className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
                  Como está o clima da sua sala nesta semana?
                </Text>

                <View accessibilityRole="radiogroup" className="mt-inset flex-row gap-stack">
                  {MOODS.map((mood) => {
                    const active = selected === mood.score;
                    return (
                      <Pressable
                        key={mood.score}
                        accessibilityRole="radio"
                        accessibilityLabel={mood.label}
                        accessibilityState={{ selected: active }}
                        onPress={() => {
                          if (!active) tick();
                          setSelected(mood.score);
                        }}
                        className={cn(
                          "min-h-[64px] flex-1 items-center justify-center rounded-control border-2 active:opacity-70",
                          active ? "border-primary bg-card" : "border-transparent bg-secondary",
                        )}
                      >
                        <RNText style={{ fontSize: 30, lineHeight: 38, opacity: selected === null || active ? 1 : 0.5 }}>
                          {mood.emoji}
                        </RNText>
                      </Pressable>
                    );
                  })}
                </View>
                <Text
                  className={cn(
                    "mt-stack text-[15px] leading-[21px]",
                    selectedMood ? "font-ubuntu-medium text-primary" : "font-ubuntu text-muted-foreground",
                  )}
                >
                  {selectedMood ? selectedMood.label : "Toque em um rosto para escolher."}
                </Text>

                <TextInput
                  accessibilityLabel="Comentário (opcional)"
                  value={comment}
                  onChangeText={(text) => setComment(text.slice(0, COMMENT_LIMIT))}
                  maxLength={COMMENT_LIMIT}
                  multiline
                  textAlignVertical="top"
                  placeholder="Quer comentar algo? (opcional)"
                  placeholderTextColor={colors.mutedForeground}
                  className="mt-inset min-h-[96px] rounded-control bg-input px-inset py-3 font-ubuntu text-[17px] leading-[22px] text-foreground"
                />
                <Text className="mt-inline text-right font-ubuntu text-[13px] text-muted-foreground">
                  {comment.length}/{COMMENT_LIMIT}
                </Text>

                {sendError ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="mt-stack font-ubuntu text-[15px] leading-[21px] text-destructive"
                  >
                    {sendError}
                  </Text>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: selected === null, busy: sending }}
                  disabled={selected === null}
                  onPress={() => void send()}
                  className={cn(
                    "mt-item min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80",
                    selected === null && "opacity-40",
                  )}
                >
                  {sending ? <ActivityIndicator color={colors.brandForeground} /> : null}
                  <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">
                    {sending ? "Enviando" : "Enviar resposta"}
                  </Text>
                </Pressable>
                <Text className="mt-item font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
                  Sua resposta é confidencial e ajuda a coordenação a entender cada turma. Você responde uma vez por
                  semana.
                </Text>
              </View>
            )}

            {climate.blocked === "admin" ? null : (
              <Text className="mb-stack mt-group font-ubuntu-medium text-[17px] text-foreground">
                Semanas anteriores
              </Text>
            )}
          </>
        ) : loadError ? (
          <View className="gap-item">
            <Text className="font-ubuntu text-[17px] leading-[24px] text-foreground">
              {loadError === "unavailable"
                ? "O Clima de Turma não está disponível nesta visualização."
                : loadError === "server"
                  ? "Não foi possível carregar o Clima de Turma. A plataforma não respondeu como esperado; tente de novo em instantes."
                  : "Não foi possível carregar o Clima de Turma. Confira sua conexão."}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void load()}
              className="min-h-[48px] items-center justify-center rounded-control bg-primary/15 px-inset active:opacity-70"
            >
              <Text className="font-ubuntu-medium text-[17px] text-primary">Tentar de novo</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-item" accessibilityLabel="Carregando o Clima de Turma">
            <View className="h-[14px] w-[200px] rounded-control bg-muted" />
            <View className="h-[28px] w-full rounded-control bg-muted" />
            <View className="h-[64px] w-full rounded-control bg-muted" />
            <View className="h-[96px] w-full rounded-control bg-muted" />
          </View>
        )}
      </View>
    </View>
  );

  const history = climate && climate.blocked !== "admin" ? climate.history : [];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <HistoryRow answer={item} />}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          climate && climate.blocked !== "admin" ? (
            <View className="px-margin" style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}>
              <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                Suas respostas de outras semanas aparecem aqui.
              </Text>
            </View>
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}
      />
    </KeyboardAvoidingView>
  );
}

function Separator() {
  return (
    <View className="px-margin" style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}>
      <View className="ml-[52px] h-hairline bg-foreground/10" />
    </View>
  );
}

function HistoryRow({ answer }: { answer: Answer }) {
  const mood = moodFor(answer.moodScore);
  return (
    <View
      accessible
      accessibilityLabel={`Semana de ${weekRangeLabel(answer.weekStart)}: ${mood.label}${answer.comment ? `. ${answer.comment}` : ""}`}
      className="min-h-[56px] flex-row items-center gap-item px-margin py-stack"
      style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}
    >
      <RNText style={{ width: 40, fontSize: 28, lineHeight: 36 }}>{mood.emoji}</RNText>
      <View className="flex-1">
        <Text className="font-ubuntu text-[17px] leading-[22px] text-foreground">
          {weekRangeLabel(answer.weekStart)}
        </Text>
        {answer.comment ? (
          <Text numberOfLines={2} className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
            {answer.comment}
          </Text>
        ) : null}
      </View>
      <Text className="font-ubuntu text-[15px] text-muted-foreground">{mood.label}</Text>
    </View>
  );
}
