import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initialsOf } from "@/lib/climate";
import { cn } from "@/lib/utils";

interface AvatarProps {
  name: string;
  url: string | null;
  size: number;
  /** On the blue band the fallback is a pale disc; elsewhere it is the app's blue. */
  onBrand?: boolean;
}

export function Avatar({ name, url, size, onBrand = false }: AvatarProps) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (url) {
    return (
      <Image
        source={{ uri: url }}
        contentFit="cover"
        transition={200}
        accessibilityLabel={`Foto de ${name}`}
        style={shape}
      />
    );
  }
  return (
    <View
      style={shape}
      className={cn("items-center justify-center", onBrand ? "bg-brand-foreground/20" : "bg-brand")}
    >
      <Text className="font-ubuntu-bold text-brand-foreground" style={{ fontSize: size * 0.38 }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}
