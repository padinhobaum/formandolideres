import { Redirect, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AnswerRow,
  answersLabel,
  type ClimateClass,
  DeltaText,
  Distribution,
} from "@/components/app/ClimateReport";
import { ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { ApiError, getClimateResults, summarizeClimate, type SummarizeClimateOutput } from "@/lib/api.gen";
import { averageLabel, deltaLabel, moodForAverage, weekRangeLabel } from "@/lib/climate";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type Summary = NonNullable<SummarizeClimateOutput["summary"]>;
type SummaryState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; summary: Summary }
  | { status: "failed"; message: string };

export default function ClimateReportScreen() {
  const { session, loading } = useSession();
  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) return <Redirect href="/entrar" />;
  return <Report />;
}

function Report() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ semana?: string }>();
  const week = typeof params.semana === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.semana) ? params.semana : null;
  const { data, error, load, refreshing, refresh } = useLoad(() =>
    getClimateResults(week ? { weekStart: week } : {}),
  );
  const [summary, setSummary] = useState<SummaryState>({ status: "idle" });

  const withComments = data ? data.classes.filter((item) => item.responses.some((answer) => answer.comment)) : [];

  async function summarize() {
    if (!data || summary.status === "loading") return;
    setSummary({ status: "loading" });
    try {
      const answer = await summarizeClimate({ weekStart: data.weekStart });
      setSummary(
        answer.summary
          ? { status: "done", summary: answer.summary }
          : { status: "failed", message: "Nenhum líder escreveu um comentário nesta semana." },
      );
    } catch (cause) {
      setSummary({
        status: "failed",
        message:
          cause instanceof ApiError && cause.status === 429
            ? "Muitos pedidos em pouco tempo. Tente de novo em instantes."
            : cause instanceof ApiError && cause.status === 403
              ? "O resumo é exclusivo da coordenação."
              : "Não foi possível gerar o resumo agora. Tente de novo.",
      });
    }
  }

  const header = (
    <View style={readable}>
      {data ? (
        <>
          <Text accessibilityRole="header" className="font-ubuntu-bold text-[28px] leading-[34px] text-foreground">
            Clima das Turmas
          </Text>
          <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
            Semana de {weekRangeLabel(data.weekStart)} de {data.weekStart.slice(0, 4)}
          </Text>

          {data.total === 0 || data.average === null ? (
            <Text className="mt-group font-ubuntu text-[17px] leading-[24px] text-foreground">
              Nenhuma resposta foi enviada nesta semana, então ainda não há relatório.
            </Text>
          ) : (
            <>
              <SectionTitle>Resumo da semana</SectionTitle>
              <View className="flex-row flex-wrap gap-stack">
                <Figure label="Respostas" value={String(data.total)} note={`em ${data.classes.length} ${data.classes.length === 1 ? "sala" : "salas"}`} />
                <Figure
                  label="Média geral"
                  value={`${averageLabel(data.average)} ${moodForAverage(data.average).emoji}`}
                  note="de 5 pontos"
                />
                <Figure
                  label="Semana anterior"
                  value={data.previousAverage === null ? "—" : deltaLabel(data.average - data.previousAverage)}
                  note={
                    data.previousAverage === null
                      ? "sem respostas"
                      : `média de ${averageLabel(data.previousAverage)}`
                  }
                />
                <Figure
                  label="Alertas"
                  value={String(data.alerts)}
                  note={data.alerts === 1 ? "resposta negativa" : "respostas negativas"}
                />
              </View>

              <SectionTitle>Distribuição das respostas</SectionTitle>
              <View className="rounded-card bg-card p-inset">
                <Distribution distribution={data.distribution} />
              </View>

              {data.insights.length > 0 ? (
                <>
                  <SectionTitle>Insights para gestores</SectionTitle>
                  <View className="gap-stack rounded-card bg-card p-inset">
                    {data.insights.map((insight) => (
                      <Bullet key={insight}>{insight}</Bullet>
                    ))}
                  </View>
                </>
              ) : null}

              <SectionTitle>Resumo das respostas escritas</SectionTitle>
              {withComments.length === 0 ? (
                <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                  Nenhum líder escreveu um comentário nesta semana.
                </Text>
              ) : summary.status === "done" ? (
                <View className="rounded-card bg-card p-inset">
                  {summary.summary.resumo ? (
                    <Text className="font-ubuntu text-[17px] leading-[24px] text-foreground">
                      {summary.summary.resumo}
                    </Text>
                  ) : null}
                  <SummaryList title="Temas recorrentes" items={summary.summary.temas} />
                  <SummaryList title="Pontos de atenção" items={summary.summary.pontosAtencao} />
                  <SummaryList title="Ações recomendadas" items={summary.summary.acoes} />
                  <Text className="mt-item font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
                    Resumo escrito por inteligência artificial a partir dos comentários dos líderes.
                  </Text>
                </View>
              ) : summary.status === "loading" ? (
                <View className="rounded-card bg-card p-inset">
                  <ListSkeleton rows={2} label="Lendo os comentários dos líderes" />
                  <Text
                    accessibilityLiveRegion="polite"
                    className="mt-item font-ubuntu text-[13px] leading-[18px] text-muted-foreground"
                  >
                    Lendo os comentários dos líderes. Isso pode levar alguns segundos.
                  </Text>
                </View>
              ) : (
                <View className="gap-stack">
                  {summary.status === "failed" ? (
                    <Text
                      accessibilityLiveRegion="polite"
                      className="font-ubuntu text-[15px] leading-[21px] text-destructive"
                    >
                      {summary.message}
                    </Text>
                  ) : (
                    <Text className="font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
                      A inteligência artificial lê os comentários da semana e aponta temas, pontos de atenção e ações.
                    </Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void summarize()}
                    className="min-h-[48px] items-center justify-center rounded-control bg-primary/15 px-inset active:opacity-70"
                  >
                    <Text className="font-ubuntu-medium text-[17px] text-primary">
                      {summary.status === "failed" ? "Tentar de novo" : "Gerar resumo com IA"}
                    </Text>
                  </Pressable>
                </View>
              )}

              <SectionTitle>Detalhamento por sala</SectionTitle>
            </>
          )}
        </>
      ) : error ? (
        <LoadFailed error={error} what="o relatório do Clima de Turma" onRetry={() => void load()} />
      ) : (
        <ListSkeleton rows={5} label="Carregando o relatório do Clima de Turma" />
      )}
    </View>
  );

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      data={data && data.total > 0 ? data.classes : []}
      keyExtractor={(item) => item.name}
      renderItem={({ item }) => <ClassSection item={item} />}
      ItemSeparatorComponent={Gap}
      ListHeaderComponent={header}
      ListFooterComponent={
        refreshing ? undefined : data && data.total > 0 ? (
          <Text style={readable} className="mt-group text-center font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
            Formando Líderes · Born to Lead
          </Text>
        ) : undefined
      }
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
      }
      contentContainerStyle={{
        paddingHorizontal: space.margin,
        paddingTop: space.inset,
        paddingBottom: insets.bottom + space.group,
      }}
    />
  );
}

function Gap() {
  return <View className="h-item" />;
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="mb-item mt-group font-ubuntu-medium text-[17px] text-foreground">
      {children}
    </Text>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View accessible className="min-w-[140px] flex-1 rounded-card bg-card p-inset">
      <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">{label}</Text>
      <Text
        className="font-ubuntu-bold text-[28px] leading-[36px] text-foreground"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">{note}</Text>
    </View>
  );
}

function Bullet({ children }: { children: string }) {
  return (
    <View className="flex-row gap-stack">
      <View className="mt-[9px] h-[6px] w-[6px] rounded-full bg-primary" />
      <Text className="flex-1 font-ubuntu text-[15px] leading-[22px] text-foreground">{children}</Text>
    </View>
  );
}

function SummaryList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <View className="mt-item gap-stack">
      <Text className="font-ubuntu-medium text-[15px] leading-[21px] text-foreground">{title}</Text>
      {items.map((item) => (
        <Bullet key={item}>{item}</Bullet>
      ))}
    </View>
  );
}

function ClassSection({ item }: { item: ClimateClass }) {
  const mood = moodForAverage(item.average);
  const written = item.responses.filter((answer) => answer.comment);
  return (
    <View style={readable} className="rounded-card bg-card p-inset">
      <View className="flex-row items-start gap-item">
        <View className="flex-1">
          <Text className="font-ubuntu-medium text-[17px] leading-[22px] text-foreground">{item.name}</Text>
          <Text className="font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
            {answersLabel(item.count)} · clima {mood.label.toLowerCase()}
          </Text>
        </View>
        <View className="items-end">
          <Text
            className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {averageLabel(item.average)} {mood.emoji}
          </Text>
          {item.delta !== null ? <DeltaText delta={item.delta} short /> : null}
        </View>
      </View>
      {written.length > 0 ? (
        <View className="mt-stack">
          {written.map((answer) => (
            <AnswerRow key={answer.id} answer={answer} />
          ))}
        </View>
      ) : (
        <Text className="mt-stack font-ubuntu text-[13px] leading-[18px] text-muted-foreground">
          Sem comentários escritos.
        </Text>
      )}
    </View>
  );
}
