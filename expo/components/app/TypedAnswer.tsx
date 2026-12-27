import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { RichText } from "@/components/app/RichText";
import { useReduceMotion } from "@/lib/motion";
import { typedSoFar } from "@/lib/typing";

const TICK = 28;
// A long answer writes faster, so none takes much more than four seconds.
const TICKS = 150;

/** An answer that writes itself out; with Reduce Motion it is shown whole. */
export function TypedAnswer({ content, onDone }: { content: string; onDone?: () => void }) {
  const reduceMotion = useReduceMotion();
  const [shown, setShown] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (reduceMotion) {
      setShown(content.length);
      done.current?.();
      return;
    }
    const step = Math.max(2, Math.ceil(content.length / TICKS));
    let at = 0;
    const timer = setInterval(() => {
      at = Math.min(content.length, at + step);
      setShown(at);
      if (at >= content.length) {
        clearInterval(timer);
        done.current?.();
      }
    }, TICK);
    return () => clearInterval(timer);
  }, [content, reduceMotion]);

  return (
    <View accessible accessibilityLabel={content}>
      <RichText content={typedSoFar(content, shown) || " "} />
    </View>
  );
}
