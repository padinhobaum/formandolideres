import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

/**
 * The opening of the app: the logo grows into place on the brand blue, then the blue lifts off the first screen.
 * Shown once per launch, over everything, and skipped under Reduce Motion.
 */
export function LaunchLogo() {
  const colors = useThemeColors();
  const reduceMotion = useReduceMotion();
  const [done, setDone] = useState(false);
  const logo = useSharedValue(0);
  const cover = useSharedValue(1);

  useEffect(() => {
    logo.value = withSpring(1, { dampingRatio: 0.7, duration: 700 });
    cover.value = withDelay(
      1300,
      withTiming(0, { duration: 350 }, (finished) => {
        if (finished) scheduleOnRN(setDone, true);
      }),
    );
  }, [logo, cover]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, logo.value * 2),
    transform: [
      { scale: 0.7 + logo.value * 0.3 },
      { translateY: (1 - logo.value) * 12 },
    ],
  }));

  if (done || reduceMotion) return null;
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: colors.brand,
          alignItems: "center",
          justifyContent: "center",
        },
        coverStyle,
      ]}
    >
      <Animated.View style={logoStyle}>
        <Image
          source={require("../../assets/logo-white.png")}
          contentFit="contain"
          style={{ width: 220, aspectRatio: 1920 / 592 }}
        />
      </Animated.View>
    </Animated.View>
  );
}
