import { TabScene } from "@/components/app/TabScene";
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { NoticeRow, RowDivider } from "@/components/app/NoticeRow";
import {
  EmptyNote,
  ListSkeleton,
  LoadFailed,
  ScreenTitle,
} from "@/components/app/States";
import { SegmentedControl } from "@/components/native";
import { listNotices } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { sampleNotices } from "@/lib/sample-data";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";
import { useTabInsets } from "@/lib/useTabInsets";

type Filter = "all" | "notices" | "articles";

export default function MuralScreen() {
  const colors = useThemeColors();
  const pad = useTabInsets();
  const [filter, setFilter] = useState<Filter>("all");
  const { data, error, load, refreshing, refresh } = useLoad(listNotices, sampleNotices);
  const notices = (data?.notices ?? []).filter(
    (notice) =>
      filter === "all" || (filter === "articles") === notice.isArticle,
  );

  return (
    <TabScene name="mural">
      <FlatList
        style={{ backgroundColor: colors.background }}
        // Set here, not left to the tab bar: iPhone then keeps the page clear of the status bar and the tab bar from the first frame.
        contentInsetAdjustmentBehavior="automatic"
        data={notices}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={readable}>
            <NoticeRow notice={item} />
          </View>
        )}
        ItemSeparatorComponent={() => (
          <View style={readable}>
            <RowDivider />
          </View>
        )}
        ListHeaderComponent={
          <View style={readable} className="gap-inset pb-stack">
            <ScreenTitle>Mural</ScreenTitle>
            <SegmentedControl<Filter>
              options={[
                { label: "Tudo", value: "all" },
                { label: "Avisos", value: "notices" },
                { label: "Artigos", value: "articles" },
              ]}
              value={filter}
              onChange={setFilter}
            />
          </View>
        }
        ListEmptyComponent={
          <View style={readable}>
            {data ? (
              <EmptyNote>
                {filter === "articles"
                  ? "Os artigos do Formando Líderes aparecem aqui."
                  : "Os avisos da coordenação aparecem aqui."}
              </EmptyNote>
            ) : error ? (
              <LoadFailed
                error={error}
                what="o Mural"
                onRetry={() => void load()}
              />
            ) : (
              <ListSkeleton label="Carregando o Mural" />
            )}
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={{ paddingHorizontal: space.margin, ...pad }}
      />
    </TabScene>
  );
}
