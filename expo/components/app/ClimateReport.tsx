import { SymbolView } from "expo-symbols";
import { Pressable, Text as RNText, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { GetClimateResultsOutput } from "@/lib/api.gen";
import { averageLabel, deltaLabel, MOODS, moodFor, shiftWeek, trendOf, weekRangeLabel } from "@/lib/climate";
import { tick } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export type ClimateResults = GetClimateResultsOutput;
export type ClimateClass = ClimateResults["classes"][number];

// One fill per face, from the website's report; each has its dark-appearance pair.
const MOOD_FILL: Record<number, string> = {
  1: "bg-red-500 dark:bg-red-400",
  2: "bg-orange-500 dark:bg-orange-400",
  3: "bg-yellow-500 dark:bg-yellow-400",
  4: "bg-lime-500 dark:bg-lime-400",
  5: "bg-emerald-500 dark:bg-emerald-400",
};

const TREND_TEXT = {
  up: "text-emerald-700 dark:text-emerald-400",
  down: "text-destructive",
  flat: "text-muted-foreground",
} as const;

/** Moves between weeks; it never goes past the week that is open for answers now. */
export function WeekSwitcher({
  weekStart,
  currentWeekStart,
  onChange,
}: {
  weekStart: string;
  currentWeekStart: string;
  onChange: (weekStart: string) => void;
}) {
  const colors = useThemeColors();
  const isCurrent = weekStart >= currentWeekStart;
  const go = (weeks: number) => {
    tick();
    onChange(shiftWeek(weekStart, weeks));
  };
  return (
    <View className="flex-row items-center gap-stack">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Semana anterior"
        onPress={() => go(-1)}
        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-secondary active:opacity-70"
      >
        <SymbolView {...symbolProps("chevron.left")} size={18} tintColor={colors.foreground} />
      </Pressable>
      <View className="min-h-[44px] flex-1 items-center justify-center">
        <Text className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">
          {weekRangeLabel(weekStart)}
        </Text>
        <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
          {isCurrent ? "Semana atual" : `Semana de ${weekStart.slice(0, 4)}`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próxima semana"
        accessibilityState={{ disabled: isCurrent }}
        disabled={isCurrent}
        onPress={() => go(1)}
        className={cn(
          "min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-secondary active:opacity-70",
          isCurrent && "opacity-40",
        )}
      >
        <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.foreground} />
      </Pressable>
    </View>
  );
}

/** How many answers each face got, as five bars. */
export function Distribution({ distribution }: { distribution: ClimateResults["distribution"] }) {
  const most = Math.max(1, ...distribution.map((entry) => entry.count));
  return (
    <View className="flex-row gap-stack">
      {MOODS.map((mood) => {
        const count = distribution.find((entry) => entry.score === mood.score)?.count ?? 0;
        return (
          <View
            key={mood.score}
            accessible
            accessibilityLabel={`${mood.label}: ${count} ${count === 1 ? "resposta" : "respostas"}`}
            className="flex-1 items-center"
          >
            <Text className="font-ubuntu-medium text-[15px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
              {count}
            </Text>
            <View className="mt-inline h-[72px] w-full justify-end overflow-hidden rounded-control bg-secondary">
              <View className={MOOD_FILL[mood.score]} style={{ height: `${(count / most) * 100}%` }} />
            </View>
            <RNText style={{ fontSize: 22, lineHeight: 30, marginTop: 4 }}>{mood.emoji}</RNText>
          </View>
        );
      })}
    </View>
  );
}

/** "+0,5 em relação à semana anterior", colored by which way it moved. */
export function DeltaText({ delta, short = false }: { delta: number; short?: boolean }) {
  return (
    <Text
      className={cn("font-ubuntu text-[13px] leading-[18px]", TREND_TEXT[trendOf(delta)])}
      style={{ fontVariant: ["tabular-nums"] }}
    >
      {deltaLabel(delta)}
      {short ? "" : " em relação à semana anterior"}
    </Text>
  );
}

/** One leader's answer: the face, who answered and what they wrote. */
export function AnswerRow({ answer, when }: { answer: ClimateClass["responses"][number]; when?: string }) {
  const mood = moodFor(answer.moodScore);
  return (
    <View
      accessible
      accessibilityLabel={`${answer.author}: ${mood.label}${answer.comment ? `. ${answer.comment}` : ""}`}
      className="flex-row gap-item py-stack"
    >
      <RNText style={{ width: 32, fontSize: 24, lineHeight: 32 }}>{mood.emoji}</RNText>
      <View className="flex-1">
        <Text className="font-ubuntu-medium text-[15px] leading-[21px] text-foreground">{answer.author}</Text>
        <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
          {when ? `${mood.label} · ${when}` : mood.label}
        </Text>
        {answer.comment ? (
          <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-foreground">{answer.comment}</Text>
        ) : null}
      </View>
    </View>
  );
}

export const answersLabel = (count: number) => `${count} ${count === 1 ? "resposta" : "respostas"}`;
export { averageLabel };
