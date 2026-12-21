import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";

import { Text } from "@/components/ui/Text";
import type { GetHomeOutput } from "@/lib/api.gen";
import { useReduceMotion } from "@/lib/motion";
import { openInApp } from "@/lib/open";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Banner = GetHomeOutput["banners"][number];

const CARD = 300;
const STEP = CARD + space.item;
const FADE = 36;
/** The portal turns its banners every five seconds. */
const TURN_MS = 5000;

/**
 * The Home highlights in a row that turns by itself, as on the website. It turns only while `active`, never under
 * Reduce Motion until asked, and stops when the person drags it or presses pause. Where a banner is cut by the
 * edge of the row, it fades into the page.
 */
export function BannerCarousel({
  banners,
  active,
}: {
  banners: Banner[];
  active: boolean;
}) {
  const colors = useThemeColors();
  const reduceMotion = useReduceMotion();
  const scroll = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(!reduceMotion);
  const [width, setWidth] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });
  const many = banners.length > 1;
  const max = Math.max(0, banners.length * STEP - space.item - width);
  // The last banners cannot reach the left edge: they rest where the row ends.
  const offsetOf = (position: number) => Math.min(position * STEP, max);

  useEffect(() => {
    if (!playing || !active || !many || width === 0) return;
    const id = setInterval(() => {
      // From the end of the row the next turn goes back to the first banner.
      const next = index * STEP >= max ? 0 : index + 1;
      scroll.current?.scrollTo({
        x: Math.min(next * STEP, max),
        animated: true,
      });
      setIndex(next);
    }, TURN_MS);
    return () => clearInterval(id);
  }, [playing, active, many, width, max, index]);

  function go(position: number) {
    setPlaying(false);
    setIndex(position);
    scroll.current?.scrollTo({ x: offsetOf(position), animated: true });
  }

  const page = `${colors.background}00`;
  return (
    <View>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <ScrollView
          ref={scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={STEP}
          decelerationRate="fast"
          scrollEventThrottle={32}
          onScrollBeginDrag={() => setPlaying(false)}
          onScroll={(event) => {
            const x = event.nativeEvent.contentOffset.x;
            const start = x <= 1;
            const end = x >= max - 1;
            if (start !== edges.start || end !== edges.end)
              setEdges({ start, end });
            // At the end of the row the last banner is the one in view.
            const position =
              end && max > 0 ? banners.length - 1 : Math.round(x / STEP);
            if (position !== index) setIndex(position);
          }}
          contentContainerStyle={{ gap: space.item }}
        >
          {banners.map((banner) => (
            <BannerCard key={banner.id} banner={banner} />
          ))}
        </ScrollView>
        {many && !edges.start ? (
          <LinearGradient
            pointerEvents="none"
            colors={[colors.background, page]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: FADE,
            }}
          />
        ) : null}
        {many && !edges.end ? (
          <LinearGradient
            pointerEvents="none"
            colors={[page, colors.background]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: FADE,
            }}
          />
        ) : null}
      </View>

      {many ? (
        <View className="flex-row items-center">
          <View className="flex-1 flex-row items-center">
            {banners.map((banner, position) => (
              <Pressable
                key={banner.id}
                accessibilityRole="button"
                accessibilityLabel={`Destaque ${position + 1} de ${banners.length}`}
                accessibilityState={{ selected: position === index }}
                onPress={() => go(position)}
                className="min-h-[44px] min-w-[24px] items-center justify-center active:opacity-60"
              >
                <View
                  className={
                    position === index ? "bg-primary" : "bg-foreground/20"
                  }
                  style={{
                    width: position === index ? 18 : 8,
                    height: 8,
                    borderRadius: 4,
                  }}
                />
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              playing ? "Pausar destaques" : "Reproduzir destaques"
            }
            onPress={() => setPlaying((current) => !current)}
            className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
          >
            <SymbolView
              key={playing ? "pause" : "play"}
              {...symbolProps(playing ? "pause.fill" : "play.fill", {
                android: playing ? "pause" : "play_arrow",
              })}
              size={18}
              tintColor={colors.mutedForeground}
            />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/** One Home highlight, as on the website: the image under a wash of the banner's color, with its title and button. */
function BannerCard({ banner }: { banner: Banner }) {
  const color = banner.highlightColor;
  const url = banner.buttonText ? banner.buttonUrl : null;
  return (
    <View
      accessibilityLabel={banner.title ?? "Destaque"}
      style={{
        width: 300,
        aspectRatio: 16 / 9,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: color,
      }}
    >
      {banner.isVideo ? null : (
        <Image
          source={{ uri: banner.mediaUrl }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={[`${color}cc`, `${color}55`, `${color}00`]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <View className="flex-1 items-start justify-end gap-stack p-inset">
        {banner.category ? (
          <View
            className="rounded-full px-item py-inline"
            style={{ backgroundColor: color }}
          >
            <Text className="font-ubuntu-bold text-[11px] uppercase tracking-wider text-white">
              {banner.category}
            </Text>
          </View>
        ) : null}
        {banner.title ? (
          <Text
            numberOfLines={2}
            className="font-ubuntu-bold text-[20px] leading-[25px] text-white"
          >
            {banner.title}
          </Text>
        ) : null}
        {url ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={banner.buttonText ?? undefined}
            onPress={() => void openInApp(url)}
            className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-white px-inset active:opacity-80"
          >
            <Text className="font-ubuntu-medium text-[15px]" style={{ color }}>
              {banner.buttonText}
            </Text>
            <SymbolView
              {...symbolProps("arrow.up.right", { android: "open_in_new" })}
              size={14}
              tintColor={color}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
