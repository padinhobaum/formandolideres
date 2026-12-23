import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text as RNText, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AnswerRow,
  answersLabel,
  type ClimateClass,
  DeltaText,
  Distribution,
  WeekSwitcher,
} from "@/components/app/ClimateReport";
import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { answer } from "@/lib/answer";
import { getClimateResults, type GetClimateResultsOutput } from "@/lib/api.gen";
import { averageLabel, moodForAverage } from "@/lib/climate";
import { timeAgo } from "@/lib/dates";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { type LoadError, loadError as whyLoadFailed } from "@/lib/useLoad";

/** What the coordination sees in Clima de Turma: every class's answers, week by week. */
export function ClimateResults() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [week, setWeek] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [data, setData] = useState<GetClimateResultsOutput | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const asked = useRef(0);

  // Only the answer to the latest request is shown, so tapping through weeks quickly never lands on an older one.
  const load = useCallback(async (target: string | null) => {
    const request = (asked.current += 1);
    try {
      const results = answer(await getClimateResults(target ? { weekStart: target } : {}));
      if (request !== asked.current) return;
      setData(results);
      setError(null);
    } catch (cause) {
      if (request === asked.current) setError(whyLoadFailed(cause));
    }
  }, []);

  // Read when the screen comes into view and again whenever another week is picked.
  useFocusEffect(
    useCallback(() => {
      void load(week);
    }, [load, week]),
  );

  async function refresh() {
    setRefreshing(true);
    await load(week);
    setRefreshing(false);
  }

  const shown = week ?? data?.weekStart ?? null;
  // What is on screen while another week is being read belongs to the week before it.
  const stale = data !== null && shown !== null && data.weekStart !== shown;
  const results = data && !stale ? data : null;

  const header = (
    <View style={readable} className="pb-item">
      {data && shown ? (
        <WeekSwitcher
          weekStart={shown}
          currentWeekStart={data.currentWeekStart}
          onChange={(next) => {
            setOpen(null);
            setError(null);
            setWeek(next);
          }}
        />
      ) : null}

      {results ? (
        results.total === 0 || results.average === null ? (
          <View className="mt-group">
            <Text className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
              Nenhuma resposta nesta semana
            </Text>
            <Text className="mt-stack font-ubuntu text-[17px] leading-[24px] text-muted-foreground">
              As respostas dos líderes aparecem aqui assim que forem enviadas.
            </Text>
          </View>
        ) : (
          <>
            <View className="mt-group flex-row items-center gap-item">
              <Text
                className="font-ubuntu-bold text-[56px] leading-[68px] text-foreground"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {averageLabel(results.average)}
              </Text>
              <RNText style={{ fontSize: 44, lineHeight: 56 }}>{moodForAverage(results.average).emoji}</RNText>
            </View>
            <Text className="font-ubuntu text-[17px] leading-[22px] text-foreground">
              Média geral de 5 · {answersLabel(results.total)} em {results.classes.length}{" "}
              {results.classes.length === 1 ? "sala" : "salas"}
            </Text>
            {results.previousAverage !== null ? (
              <View className="mt-inline">
                <DeltaText delta={results.average - results.previousAverage} />
              </View>
            ) : null}

            <View className="mt-group">
              <Distribution distribution={results.distribution} />
            </View>

            <Text accessibilityRole="header" className="mt-group font-ubuntu-medium text-[17px] text-foreground">
              Salas
            </Text>
          </>
        )
      ) : error && (!data || stale) ? (
        <View className="mt-group">
          <LoadFailed error={error} what="os resultados do Clima de Turma" onRetry={() => void load(week)} />
        </View>
      ) : (
        <View className="mt-group">
          <ListSkeleton label="Carregando os resultados do Clima de Turma" />
        </View>
      )}
    </View>
  );

  const hasAnswers = results !== null && results.total > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={hasAnswers ? results.classes : []}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => (
          <ClassRow
            item={item}
            open={open === item.name}
            onToggle={() => {
              tick();
              setOpen((current) => (current === item.name ? null : item.name));
            }}
          />
        )}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={header}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
        contentContainerStyle={{
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          // Room for the report button, so it never covers the last class.
          paddingBottom: insets.bottom + space.group + (hasAnswers ? 52 + space.item : 0),
        }}
      />
      {hasAnswers ? (
        <View
          className="absolute inset-x-0 bottom-0 px-margin"
          style={{ paddingBottom: insets.bottom + space.item }}
          pointerEvents="box-none"
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/clima-relatorio", params: { semana: results.weekStart } })}
            style={readable}
            className="min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-brand px-inset active:opacity-80"
          >
            <SymbolView {...symbolProps("doc.text")} size={20} tintColor={colors.brandForeground} />
            <Text className="font-ubuntu-medium text-[17px] text-brand-foreground">Relatório completo</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function Gap() {
  return <View className="h-stack" />;
}

function ClassRow({ item, open, onToggle }: { item: ClimateClass; open: boolean; onToggle: () => void }) {
  const colors = useThemeColors();
  return (
    <View style={readable} className="overflow-hidden rounded-card bg-card">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        // React Native for web does not turn the state above into the attribute screen readers there use.
        aria-expanded={open}
        accessibilityLabel={`${item.name}: média ${averageLabel(item.average)}, ${answersLabel(item.count)}`}
        onPress={onToggle}
        className="min-h-[64px] flex-row items-center gap-item px-inset py-stack active:bg-secondary"
      >
        <View className="flex-1">
          <Text className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">{item.name}</Text>
          <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
            {answersLabel(item.count)}
          </Text>
        </View>
        <View className="items-end">
          <View className="flex-row items-center gap-stack">
            <RNText style={{ fontSize: 22, lineHeight: 28 }}>{moodForAverage(item.average).emoji}</RNText>
            <Text
              className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {averageLabel(item.average)}
            </Text>
          </View>
          {item.delta !== null ? <DeltaText delta={item.delta} short /> : null}
        </View>
        <SymbolView
          {...symbolProps(open ? "chevron.up" : "chevron.down")}
          size={16}
          tintColor={colors.mutedForeground}
        />
      </Pressable>
      {open ? (
        <View className="px-inset pb-stack">
          {item.responses.map((answer) => (
            <AnswerRow key={answer.id} answer={answer} when={timeAgo(answer.createdAt)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
