import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useKeyboardOpen } from "@/lib/keyboard";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

/**
 * The writing bar fixed at the bottom of a conversation. What was typed stays in the field when sending fails.
 * `replyingTo` shows who the text answers, with a way to drop it.
 */
export function Composer({
  placeholder,
  limit,
  replyingTo,
  onCancelReply,
  onSend,
  onTyping,
  floating,
}: {
  placeholder: string;
  limit: number;
  replyingTo?: string | null;
  onCancelReply?: () => void;
  /** Resolves when the text was sent; throws to keep it in the field. */
  onSend: (text: string) => Promise<void>;
  /** Told whether the field holds text, each time that changes. */
  onTyping?: (typing: boolean) => void;
  /** The field and its send button share one rounded surface resting on the screen's ground. */
  floating?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  // Resting on the keyboard there is no home indicator to clear.
  const keyboardOpen = useKeyboardOpen();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = text.trim().length > 0 && !sending;

  async function send() {
    if (!ready) return;
    setSending(true);
    setFailed(false);
    try {
      await onSend(text.trim());
      setText("");
      onTyping?.(false);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <View className={`px-margin pt-stack ${floating ? "bg-background" : "bg-card"}`} style={{ paddingBottom: keyboardOpen ? space.stack : Math.max(insets.bottom, space.stack) }}>
      <View style={readable}>
        {replyingTo ? (
          <View className="mb-inline flex-row items-center">
            <Text numberOfLines={1} className="flex-1 font-ubuntu text-[13px] text-muted-foreground">
              Respondendo a {replyingTo}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancelar resposta"
              onPress={onCancelReply}
              className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
            >
              <SymbolView {...symbolProps("xmark")} size={16} tintColor={colors.mutedForeground} />
            </Pressable>
          </View>
        ) : null}
        {failed ? (
          <Text accessibilityLiveRegion="polite" className="mb-inline font-ubuntu text-[13px] text-destructive">
            Não foi possível enviar. Seu texto continua aqui: tente de novo.
          </Text>
        ) : null}
        <View className={floating ? "flex-row items-end rounded-[26px] bg-input py-inline pl-inline pr-inline" : "flex-row items-end gap-stack"}>
          <TextInput
            accessibilityLabel={placeholder}
            value={text}
            onChangeText={(next) => {
              setText(next.slice(0, limit));
              onTyping?.(next.trim().length > 0);
            }}
            maxLength={limit}
            multiline
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            className={`max-h-[120px] min-h-[44px] flex-1 px-inset py-[10px] font-ubuntu text-[17px] leading-[22px] text-foreground ${floating ? "" : "rounded-control bg-input"}`}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar"
            accessibilityState={{ disabled: !ready, busy: sending }}
            disabled={!ready}
            onPress={() => void send()}
            className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-brand active:opacity-80 ${ready || sending ? "" : "opacity-40"}`}
          >
            {sending ? (
              <ActivityIndicator color={colors.brandForeground} />
            ) : (
              <SymbolView {...symbolProps("arrow.up")} size={20} tintColor={colors.brandForeground} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}
