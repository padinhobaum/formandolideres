import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { ListNoticesOutput } from "@/lib/api.gen";
import { timeAgo } from "@/lib/dates";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export type Notice = ListNoticesOutput["notices"][number];

/** One notice or article in a list: unread ones carry a dot and a bolder title; the whole row opens it. */
export function NoticeRow({ notice }: { notice: Notice }) {
  const router = useRouter();
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${notice.read ? "" : "Não lido. "}${notice.isArticle ? "Artigo" : "Aviso"}: ${notice.title}`}
      onPress={() => router.push({ pathname: "/aviso/[id]", params: { id: notice.id } })}
      className="min-h-[64px] flex-row items-center gap-item py-item active:opacity-70"
    >
      <View className="flex-1">
        <View className="flex-row items-center gap-stack">
          {notice.read ? null : <View className="h-[8px] w-[8px] rounded-full bg-primary" />}
          {notice.isPinned ? <SymbolView {...symbolProps("pin.fill")} size={14} tintColor={colors.primary} /> : null}
          <Text className="flex-1 font-ubuntu text-[13px] text-muted-foreground">
            {notice.isArticle ? "Artigo" : "Aviso"} · {timeAgo(notice.createdAt)}
          </Text>
        </View>
        <Text
          numberOfLines={2}
          className={`mt-inline text-[17px] leading-[22px] text-foreground ${notice.read ? "font-ubuntu-medium" : "font-ubuntu-bold"}`}
        >
          {notice.title}
        </Text>
        <Text numberOfLines={2} className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
          {notice.excerpt}
        </Text>
      </View>
      {notice.imageUrl ? (
        <Image
          source={{ uri: notice.imageUrl }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          style={{ width: 76, height: 76, borderRadius: 12 }}
        />
      ) : null}
    </Pressable>
  );
}

export function RowDivider() {
  return <View className="h-hairline bg-foreground/10" />;
}
