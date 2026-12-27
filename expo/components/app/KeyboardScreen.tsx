import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, View, type ViewInstance, type ViewStyle } from "react-native";

/**
 * The outermost element of a screen with a text field: lifts the content exactly to the top of the keyboard.
 * iPhone needs to know how far the screen starts below the top of the window (the header's height, which changes
 * with the device and the iOS version), so it is measured here instead of written as a fixed number.
 */
export function KeyboardScreen({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const box = useRef<ViewInstance>(null);
  const [top, setTop] = useState(0);

  const measure = useCallback(() => {
    box.current?.measureInWindow((_x, y) => {
      if (Number.isFinite(y)) setTop(Math.max(0, Math.round(y)));
    });
  }, []);

  // Once more after the screen has finished sliding in, when its place in the window is final.
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(measure, 600);
      return () => clearTimeout(timer);
    }, [measure]),
  );
  useEffect(measure, [measure]);

  return (
    <View ref={box} onLayout={measure} style={[{ flex: 1 }, style]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? top : 0}
      >
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}
