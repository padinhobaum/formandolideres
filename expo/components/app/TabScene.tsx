import { useFocusEffect } from "expo-router";
import { useCallback, type ReactNode } from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { tempo, useReduceMotion } from "@/lib/motion";

// The tab on screen now. Coming back from a pushed screen focuses the same tab again, and that must not replay.
let shown: string | null = null;

const RISE = 14;

/** Wraps a tab's screen: its content rises into place each time the person switches to that tab. */
export function TabScene({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(1);

  useFocusEffect(
    useCallback(() => {
      if (shown === name) return;
      shown = name;
      if (reduceMotion) return;
      progress.value = 0;
      progress.value = withSpring(1, { dampingRatio: 1, duration: tempo.card });
    }, [name, reduceMotion, progress]),
  );

  const style = useAnimatedStyle(() => ({
    // Opaque early in the rise, so it reads as movement and not as a fade.
    opacity: Math.min(1, progress.value * 3),
    transform: [{ translateY: (1 - progress.value) * RISE }],
  }));

  return <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>;
}
