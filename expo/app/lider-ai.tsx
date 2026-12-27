import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { Composer } from "@/components/app/Composer";
import { KeyboardScreen } from "@/components/app/KeyboardScreen";
import { Lider, type LiderEstado } from "@/components/app/Lider";
import { RichText } from "@/components/app/RichText";
import { TypedAnswer } from "@/components/app/TypedAnswer";
import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { HeaderActions } from "@/components/native/HeaderActions";
import { Text } from "@/components/ui/Text";
import { answer } from "@/lib/answer";
import { ApiError, askLiderAi, getLiderAiConversation } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { rise, useReduceMotion } from "@/lib/motion";
import { space, useThemeColors } from "@/lib/theme";
import { loadError, type LoadError } from "@/lib/useLoad";

interface Message {
  key: string;
  role: "user" | "assistant";
  content: string;
  /** Sent or answered on this visit, so it arrives with motion; a reopened conversation is already there. */
  fresh?: boolean;
}

const SUGGESTIONS = [
  "Como resolver um conflito entre colegas da sala?",
  "Como engajar a turma em um evento do colégio?",
  "Como dar um recado difícil para a turma?",
  "Como organizar melhor minhas tarefas de líder?",
];

export default function LiderAiScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const { conversa } = useLocalSearchParams<{ conversa?: string }>();
  const list = useRef<FlatList<Message>>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  // The saved conversation on screen; null until the first answer of a new one is stored.
  const [conversationId, setConversationId] = useState<string | null>(null);
  const shown = useRef<string | null>(null);
  const [opening, setOpening] = useState<"loading" | LoadError | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const counter = useRef(0);
  const [typing, setTyping] = useState(false);
  const reduceMotion = useReduceMotion();
  // The answer being written out on screen, by its key.
  const [writing, setWriting] = useState<string | null>(null);
  // The mascot talks while the answer is written, celebrates two jumps, then rests.
  const [afterAnswer, setAfterAnswer] = useState<"respondendo" | "comemorando" | null>(null);
  useEffect(() => {
    if (afterAnswer !== "comemorando") return;
    const timer = setTimeout(() => setAfterAnswer(null), 1600);
    return () => clearTimeout(timer);
  }, [afterAnswer]);
  const arriving = reduceMotion ? FadeIn.duration(160) : rise();
  const estado: LiderEstado = waiting ? "pensando" : (afterAnswer ?? (typing ? "ouvindo" : "parado"));

  const open = useCallback(async (id: string) => {
    shown.current = id;
    setConversationId(id);
    setMessages([]);
    setNotice(null);
    setAfterAnswer(null);
    setWriting(null);
    setOpening("loading");
    try {
      const saved = answer(await getLiderAiConversation({ id }));
      if (shown.current !== id) return;
      setMessages(
        saved.messages.map((message) => ({
          key: message.id,
          role: message.role === "user" ? "user" : "assistant",
          content: message.content,
        })),
      );
      setOpening(null);
    } catch (cause) {
      if (shown.current !== id) return;
      if (cause instanceof ApiError && cause.status === 404) {
        shown.current = null;
        setConversationId(null);
        setOpening(null);
        setNotice("Essa conversa não está mais no histórico.");
      } else {
        setOpening(loadError(cause));
      }
    }
  }, []);

  // The history screen comes back here with the conversation to show.
  useEffect(() => {
    if (typeof conversa === "string" && conversa && conversa !== shown.current) void open(conversa);
  }, [conversa, open]);

  function startOver() {
    shown.current = null;
    setConversationId(null);
    setMessages([]);
    setNotice(null);
    setAfterAnswer(null);
    setWriting(null);
    setOpening(null);
    router.setParams({ conversa: "" });
  }

  async function ask(text: string) {
    if (waiting || opening) throw new Error("busy");
    const question: Message = { key: `m${counter.current++}`, role: "user", content: text, fresh: true };
    const history = [...messages, question];
    setMessages(history);
    setWaiting(true);
    setNotice(null);
    setAfterAnswer(null);
    setWriting(null);
    try {
      const { reply, conversationId: savedId } = await askLiderAi({
        messages: history.map(({ role, content }) => ({ role, content })),
        conversationId,
      });
      if (savedId) {
        shown.current = savedId;
        setConversationId(savedId);
      }
      const key = `m${counter.current++}`;
      setMessages([...history, { key, role: "assistant", content: reply, fresh: true }]);
      setWriting(key);
      setAfterAnswer("respondendo");
    } catch (cause) {
      // The question leaves the conversation and stays in the field, so nothing typed is lost.
      setMessages(messages);
      if (cause instanceof ApiError && cause.status === 404) {
        // The conversation was deleted from the history meanwhile: the next send opens a new one.
        shown.current = null;
        setConversationId(null);
      }
      setNotice(
        cause instanceof BackendUnavailableError
          ? "O LíderAI não está disponível nesta visualização."
          : cause instanceof ApiError && cause.status === 404
            ? "Essa conversa foi apagada do histórico. Envie de novo para começar outra."
            : cause instanceof ApiError && cause.status === 429
              ? "Muitas perguntas em pouco tempo. Espere alguns segundos e envie de novo."
              : "O LíderAI não respondeu agora. Sua pergunta continua no campo: envie de novo.",
      );
      throw cause;
    } finally {
      setWaiting(false);
    }
  }

  return (
    <KeyboardScreen style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderActions
        actions={[
          { icon: "clock.arrow.circlepath", android: "history", label: "Histórico", onPress: () => router.push("/lider-ai-historico") },
          { icon: "square.and.pencil", label: "Nova conversa", onPress: startOver },
        ]}
      />
      <FlatList
        ref={list}
        contentInsetAdjustmentBehavior="automatic"
        data={messages}
        keyExtractor={(item) => item.key}
        // While an answer is written the list follows it line by line, without a scroll animation fighting each line.
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: !writing })}
        renderItem={({ item }) => (
          <Animated.View entering={item.fresh ? arriving : undefined} style={readable}>
            <View className={item.role === "user" ? "items-end pb-item pt-inset" : "pb-stack"}>
            {item.role === "user" ? (
              <View className="max-w-[85%] rounded-[22px] bg-brand px-inset py-[10px]">
                <Text selectable className="font-ubuntu text-[17px] leading-[24px] text-brand-foreground">
                  {item.content}
                </Text>
              </View>
            ) : item.key === writing ? (
              <TypedAnswer
                content={item.content}
                onDone={() => {
                  setWriting(null);
                  setAfterAnswer("comemorando");
                }}
              />
            ) : (
              <RichText content={item.content} />
            )}
            </View>
          </Animated.View>
        )}
        ListHeaderComponent={
          opening ? (
            <View style={readable}>
              {opening === "loading" ? (
                <ListSkeleton rows={3} label="Carregando a conversa" />
              ) : (
                <LoadFailed error={opening} what="a conversa" onRetry={() => (conversationId ? void open(conversationId) : startOver())} />
              )}
            </View>
          ) : messages.length === 0 ? (
            <View style={readable} className="gap-item">
              <View className="items-center pt-group">
                <Lider estado={estado} tamanho={132} />
              </View>
              <Text accessibilityRole="header" className="text-center font-ubuntu-bold text-[28px] leading-[34px] text-foreground">
                Como posso ajudar na sua liderança hoje?
              </Text>
              <Text className="mb-group text-center font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                Pergunte o que quiser ou comece por uma destas ideias.
              </Text>
              {SUGGESTIONS.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  accessibilityRole="button"
                  disabled={waiting}
                  onPress={() => {
                    ask(suggestion).catch(() => undefined);
                  }}
                  className="min-h-[52px] justify-center rounded-[22px] bg-card px-inset py-item active:bg-secondary"
                >
                  <Text className="font-ubuntu text-[17px] leading-[22px] text-foreground">{suggestion}</Text>
                </Pressable>
              ))}
            </View>
          ) : undefined
        }
        ListFooterComponent={
          messages.length > 0 || notice ? (
            <View style={readable} className="flex-row items-center gap-stack py-stack">
              {messages.length > 0 ? <Lider estado={writing ? "respondendo" : estado} tamanho={48} /> : null}
              {waiting || notice ? (
                <Text
                  accessibilityLiveRegion="polite"
                  className={`flex-1 font-ubuntu text-[15px] leading-[21px] ${notice ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {notice ?? "Pensando…"}
                </Text>
              ) : null}
            </View>
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group }}
      />
      <Composer placeholder="Pergunte ao LíderAI" limit={2000} onSend={ask} onTyping={setTyping} floating />
    </KeyboardScreen>
  );
}
