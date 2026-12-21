import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyNote, ListSkeleton, LoadFailed } from "@/components/app/States";
import { Text } from "@/components/ui/Text";
import { getMyResults } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { insights } from "@/lib/results";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

export default function ResultsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { data, error, load, refreshing, refresh } = useLoad(getMyResults);
  const [chosen, setChosen] = useState<string | null>(null);
  const surveys = data?.surveys ?? [];
  const survey = surveys.find((item) => item.id === chosen) ?? surveys[0];
  const notes = survey ? insights(survey) : null;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />}
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
    >
      <View style={readable}>
        {survey && notes ? (
          <>
            {surveys.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-inset"
                contentContainerStyle={{ gap: space.stack }}
              >
                {surveys.map((item) => {
                  const active = item.id === survey.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setChosen(item.id)}
                      className={`min-h-[44px] justify-center rounded-full px-inset active:opacity-70 ${active ? "bg-brand" : "bg-secondary"}`}
                    >
                      <Text className={`font-ubuntu-medium text-[15px] ${active ? "text-brand-foreground" : "text-foreground"}`}>
                        {item.bimester ? `${item.bimester}º bimestre` : item.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            <Text accessibilityRole="header" className="font-ubuntu-bold text-[22px] leading-[28px] text-foreground">
              {survey.title}
            </Text>
            <Text className="mt-inline font-ubuntu text-[15px] leading-[21px] text-muted-foreground">
              {survey.responses === 1 ? "1 resposta da turma" : `${survey.responses} respostas da turma`}
            </Text>

            {survey.responses === 0 ? (
              <View className="mt-group">
                <EmptyNote>Ainda não há respostas nesta pesquisa.</EmptyNote>
              </View>
            ) : (
              <>
                <View className="mt-group flex-row gap-item">
                  <Grade label="Nota geral" value={survey.avgGeneral} />
                  <Grade label="Comunicação" value={survey.avgCommunication} />
                </View>
                <View className="mt-group gap-inset">
                  <Share label="Contribui para um ambiente agradável" value={survey.pctEnvironment} />
                  <Share label="Mantém a turma informada" value={survey.pctInformed} />
                  <Share label="Abre espaço para os colegas" value={survey.pctSpace} />
                </View>

                <Notes title="Pontos fortes" items={notes.strengths} />
                <Notes title="Onde melhorar" items={notes.improvements} />

                {survey.comments.length > 0 ? (
                  <>
                    <Text accessibilityRole="header" className="mb-stack mt-group font-ubuntu-medium text-[17px] text-foreground">
                      Comentários da turma
                    </Text>
                    <View className="gap-stack">
                      {survey.comments.map((comment, index) => (
                        <View key={index} className="rounded-card bg-card p-inset">
                          <Text selectable className="font-ubuntu text-[15px] leading-[22px] text-foreground">
                            {comment}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : null}
              </>
            )}
          </>
        ) : data ? (
          <EmptyNote>Quando a coordenação liberar os resultados das suas pesquisas, eles aparecem aqui.</EmptyNote>
        ) : error ? (
          <LoadFailed error={error} what="os resultados" onRetry={() => void load()} />
        ) : (
          <ListSkeleton label="Carregando os resultados" />
        )}
      </View>
    </ScrollView>
  );
}

function Grade({ label, value }: { label: string; value: number }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value} de 10`} className="flex-1 rounded-card bg-card p-inset">
      <Text className="font-ubuntu text-[13px] text-muted-foreground">{label}</Text>
      <View className="mt-inline flex-row items-baseline gap-inline">
        <Text className="font-ubuntu-bold text-[34px] leading-[42px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {value.toFixed(1).replace(".", ",")}
        </Text>
        <Text className="font-ubuntu text-[15px] text-muted-foreground">de 10</Text>
      </View>
    </View>
  );
}

function Share({ label, value }: { label: string; value: number }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}% dos alunos disseram sim`}>
      <View className="flex-row items-baseline gap-stack">
        <Text className="flex-1 font-ubuntu text-[15px] leading-[21px] text-foreground">{label}</Text>
        <Text className="font-ubuntu-medium text-[17px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {value}%
        </Text>
      </View>
      <View className="mt-inline h-[8px] overflow-hidden rounded-full bg-secondary">
        <View className="h-[8px] rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </View>
    </View>
  );
}

function Notes({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <Text accessibilityRole="header" className="mb-stack mt-group font-ubuntu-medium text-[17px] text-foreground">
        {title}
      </Text>
      <View className="gap-stack">
        {items.map((item) => (
          <Text key={item} className="font-ubuntu text-[15px] leading-[22px] text-foreground">
            • {item}
          </Text>
        ))}
      </View>
    </>
  );
}
