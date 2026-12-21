import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { createForumTopic, listForumTopics, type ListForumTopicsOutput } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

type Category = ListForumTopicsOutput["categories"][number];

export default function NewTopicScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listForumTopics({})
      .then((result) => {
        if (active) setCategories(result.categories);
      })
      .catch(() => undefined); // a topic can be published without a category
    return () => {
      active = false;
    };
  }, []);

  async function publish() {
    if (sending) return;
    if (title.trim().length < 3) return setFailure("Escreva um título com pelo menos 3 letras.");
    if (!content.trim()) return setFailure("Escreva a mensagem do tópico.");
    setSending(true);
    setFailure(null);
    try {
      const topic = await createForumTopic({
        title: title.trim(),
        content: content.trim(),
        ...(categoryId ? { categoryId } : {}),
      });
      success();
      router.replace({ pathname: "/topico/[id]", params: { id: topic.id } });
    } catch {
      setFailure("Não foi possível publicar agora. Seu texto continua aqui: tente de novo.");
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group }}
      >
        <View style={readable} className="gap-item">
          <TextInput
            accessibilityLabel="Título"
            value={title}
            onChangeText={(text) => setTitle(text.slice(0, 200))}
            placeholder="Título"
            placeholderTextColor={colors.mutedForeground}
            autoFocus
            className="min-h-[52px] rounded-control bg-input px-inset font-ubuntu-medium text-[17px] text-foreground"
          />
          {categories.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.stack }}>
              {categories.map((category) => {
                const active = categoryId === category.id;
                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setCategoryId(active ? null : category.id)}
                    className={`min-h-[44px] justify-center rounded-full px-inset active:opacity-70 ${active ? "bg-brand" : "bg-secondary"}`}
                  >
                    <Text className={`font-ubuntu-medium text-[15px] ${active ? "text-brand-foreground" : "text-foreground"}`}>
                      {category.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          <TextInput
            accessibilityLabel="Mensagem"
            value={content}
            onChangeText={(text) => setContent(text.slice(0, 5000))}
            placeholder="O que você quer conversar com os outros líderes?"
            placeholderTextColor={colors.mutedForeground}
            multiline
            textAlignVertical="top"
            className="min-h-[180px] rounded-control bg-input px-inset py-3 font-ubuntu text-[17px] leading-[24px] text-foreground"
          />
          {failure ? (
            <Text accessibilityLiveRegion="polite" className="font-ubuntu text-[15px] leading-[21px] text-destructive">
              {failure}
            </Text>
          ) : null}
        </View>
      </ScrollView>
      <View className="px-margin pt-stack" style={{ paddingBottom: Math.max(insets.bottom, space.inset) }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: sending }}
          onPress={() => void publish()}
          style={readable}
          className="min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80"
        >
          {sending ? <ActivityIndicator color={colors.brandForeground} /> : null}
          <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">{sending ? "Publicando" : "Publicar"}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
