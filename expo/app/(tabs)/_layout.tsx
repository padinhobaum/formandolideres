import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { View } from "react-native";

import { useSampleData } from "@/lib/sample-data";
import { useSession } from "@/lib/supabase-auth";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const colors = useThemeColors();
  const { session, loading } = useSession();
  const sample = useSampleData();
  if (loading) return <View className="flex-1 bg-background" />;
  if (!session && !sample) return <Redirect href="/entrar" />;
  return (
    <NativeTabs tintColor={colors.primary} indicatorColor={colors.secondary} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
