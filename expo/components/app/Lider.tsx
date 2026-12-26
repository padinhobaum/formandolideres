import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

/** What the mascot is doing: idle, listening, thinking, answering or celebrating. */
export type LiderEstado = "parado" | "ouvindo" | "pensando" | "respondendo" | "comemorando";

// The drawing, exactly as in the original artwork (viewBox -60 -100 1200 1200).
const BOX = 1200;
const BOX_X = -60;
const BOX_Y = -100;
const VIEW_BOX = `${BOX_X} ${BOX_Y} ${BOX} ${BOX}`;
const VERDE = "#1d8b4b";
const CORPO =
  "M 866.382812 174.40625 C 1046.636719 354.660156 1046.636719 646.914062 866.382812 827.167969 C 686.125 1007.421875 393.875 1007.421875 213.617188 827.167969 C 33.363281 646.914062 33.363281 354.660156 213.617188 174.40625 C 393.875 -5.851562 686.125 -5.851562 866.382812 174.40625 Z";
const OLHO_ESQUERDO =
  "M 399.011719 290.566406 C 406.722656 290.566406 414.375 291.914062 421.621094 294.550781 C 439.980469 301.234375 454.441406 315.699219 461.125 334.058594 C 465.113281 345.566406 465.113281 362.832031 465.113281 391.609375 L 465.113281 501.425781 C 465.113281 530.199219 465.113281 547.464844 461.125 558.976562 C 454.441406 577.335938 439.980469 591.800781 421.621094 598.480469 C 414.375 601.121094 406.722656 602.46875 399.011719 602.46875 C 391.300781 602.46875 383.652344 601.121094 376.40625 598.480469 C 358.046875 591.800781 343.582031 577.335938 336.898438 558.976562 C 332.914062 547.464844 332.914062 530.199219 332.914062 501.425781 L 332.914062 391.609375 C 332.914062 362.832031 332.914062 345.566406 336.898438 334.058594 C 343.582031 315.699219 358.046875 301.234375 376.40625 294.550781 C 383.652344 291.914062 391.300781 290.566406 399.011719 290.566406 Z";
const OLHO_DIREITO =
  "M 680.988281 290.566406 C 688.699219 290.566406 696.347656 291.914062 703.59375 294.550781 C 721.953125 301.234375 736.417969 315.699219 743.101562 334.058594 C 747.085938 345.566406 747.085938 362.832031 747.085938 391.609375 L 747.085938 501.425781 C 747.085938 530.199219 747.085938 547.464844 743.101562 558.976562 C 736.417969 577.335938 721.953125 591.800781 703.59375 598.480469 C 696.347656 601.121094 688.699219 602.46875 680.988281 602.46875 C 673.277344 602.46875 665.625 601.121094 658.378906 598.480469 C 640.019531 591.800781 625.558594 577.335938 618.875 558.976562 C 614.886719 547.464844 614.886719 530.199219 614.886719 501.425781 L 614.886719 391.609375 C 614.886719 362.832031 614.886719 345.566406 618.875 334.058594 C 625.558594 315.699219 640.019531 301.234375 658.378906 294.550781 C 665.625 291.914062 673.277344 290.566406 680.988281 290.566406 Z";
const LACO =
  "M 295 777.972656 L 295 1040.785156 L 458.90625 958.816406 C 462.886719 965.625 467.691406 972.105469 473.53125 977.941406 C 510.246094 1014.660156 569.753906 1014.660156 606.46875 977.941406 C 612.308594 972.105469 617.113281 965.625 621.09375 958.816406 L 785 1040.785156 L 785 777.972656 L 619.21875 860.878906 C 615.617188 855.25 611.390625 849.894531 606.46875 844.972656 C 569.753906 808.257812 510.246094 808.257812 473.53125 844.972656 C 468.609375 849.894531 464.382812 855.25 460.78125 860.878906 Z";
const PONTOS = [
  { cx: 890, cy: 130, r: 22 },
  { cx: 960, cy: 90, r: 28 },
  { cx: 1040, cy: 40, r: 34 },
] as const;

// Points the parts turn and stretch around, in the drawing's own units.
const PIVOS = {
  corpo: [540, 1000],
  olhoEsquerdo: [399.0137, 446.5172],
  olhoDireito: [680.9863, 446.5172],
  laco: [540, 909.3789],
} as const;

const suave = Easing.inOut(Easing.ease);
const pose = { duration: 220, easing: suave };

function Camada({ tamanho, children }: { tamanho: number; children: React.ReactNode }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox={VIEW_BOX}>
      {children}
    </Svg>
  );
}

function Ponto({ tamanho, ponto, salto }: { tamanho: number; ponto: (typeof PONTOS)[number]; salto: SharedValue<number> }) {
  const k = tamanho / BOX;
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateY: salto.value * k }] }));
  return (
    <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: tamanho, height: tamanho }, estilo]}>
      <Camada tamanho={tamanho}>
        <Circle cx={ponto.cx} cy={ponto.cy} r={ponto.r} fill={VERDE} />
      </Camada>
    </Animated.View>
  );
}

/**
 * Líder, the LíderAI mascot. `estado` picks what it does:
 * parado breathes and blinks, ouvindo tilts and widens the eyes, pensando looks up while three dots hop,
 * respondendo bobs the eyes and pulses the bow tie, comemorando jumps, squints and swings the bow tie.
 * Purely decorative: screen readers skip it. With Reduce Motion on, it holds each pose without looping.
 */
export function Lider({ estado = "parado", tamanho = 120 }: { estado?: LiderEstado; tamanho?: number }) {
  const k = tamanho / BOX;
  const pivo = (p: readonly [number, number]) => `${(p[0] - BOX_X) * k}px ${(p[1] - BOX_Y) * k}px`;
  const cheia = { position: "absolute", left: 0, top: 0, width: tamanho, height: tamanho } as const;

  const corpoGiro = useSharedValue(0);
  const corpoX = useSharedValue(1);
  const corpoY = useSharedValue(1);
  const corpoSalto = useSharedValue(0);
  const olhoX = useSharedValue(1);
  const olhoY = useSharedValue(1);
  const olhosDX = useSharedValue(0);
  const olhosDY = useSharedValue(0);
  const lacoX = useSharedValue(1);
  const lacoY = useSharedValue(1);
  const lacoGiro = useSharedValue(0);
  const pontosVisiveis = useSharedValue(0);
  const ponto1 = useSharedValue(0);
  const ponto2 = useSharedValue(0);
  const ponto3 = useSharedValue(0);

  useEffect(() => {
    const todos = [corpoGiro, corpoX, corpoY, corpoSalto, olhoX, olhoY, olhosDX, olhosDY, lacoX, lacoY, lacoGiro, ponto1, ponto2, ponto3];
    todos.forEach((valor) => cancelAnimation(valor));

    const vai = (valor: SharedValue<number>, alvo: number, duration: number) => withTiming(alvo, { duration, easing: suave });
    const respira = () => {
      corpoX.value = withRepeat(withSequence(vai(corpoX, 1.025, 1500), vai(corpoX, 1, 1500)), -1);
      corpoY.value = withRepeat(withSequence(vai(corpoY, 0.97, 1500), vai(corpoY, 1, 1500)), -1);
    };
    const pisca = () => {
      olhoX.value = withTiming(1, pose);
      olhoY.value = withSequence(
        withTiming(1, pose),
        withRepeat(withSequence(withDelay(3680, withTiming(0.08, { duration: 120 })), withTiming(1, { duration: 200 })), -1),
      );
    };

    // Everything a state does not drive goes back to rest.
    corpoGiro.value = withTiming(estado === "ouvindo" ? -8 : 0, pose);
    corpoSalto.value = withTiming(0, pose);
    olhosDX.value = withTiming(estado === "pensando" ? 45 : 0, pose);
    lacoGiro.value = withTiming(0, pose);
    pontosVisiveis.value = withTiming(estado === "pensando" ? 1 : 0, pose);

    if (estado !== "respondendo") {
      olhosDY.value = withTiming(estado === "pensando" ? -75 : 0, pose);
      lacoX.value = withTiming(1, pose);
      lacoY.value = withTiming(1, pose);
    }
    if (estado !== "pensando") {
      ponto1.value = withTiming(0, pose);
      ponto2.value = withTiming(0, pose);
      ponto3.value = withTiming(0, pose);
    }

    switch (estado) {
      case "parado":
        respira();
        pisca();
        break;
      case "ouvindo":
        corpoX.value = withTiming(1, pose);
        corpoY.value = withTiming(1, pose);
        olhoX.value = withTiming(1.1, pose);
        olhoY.value = withTiming(1.1, pose);
        break;
      case "pensando": {
        respira();
        pisca();
        const pula = (valor: SharedValue<number>, atraso: number) => {
          valor.value = withDelay(atraso, withRepeat(withSequence(vai(valor, -30, 500), vai(valor, 0, 500)), -1));
        };
        pula(ponto1, 0);
        pula(ponto2, 150);
        pula(ponto3, 300);
        break;
      }
      case "respondendo":
        respira();
        pisca();
        olhosDY.value = withSequence(vai(olhosDY, 0, 150), withRepeat(vai(olhosDY, -18, 500), -1, true));
        lacoX.value = withSequence(vai(lacoX, 1, 120), withRepeat(vai(lacoX, 1.08, 350), -1, true));
        lacoY.value = withSequence(vai(lacoY, 1, 120), withRepeat(vai(lacoY, 0.9, 350), -1, true));
        break;
      case "comemorando":
        olhoX.value = withTiming(1, pose);
        olhoY.value = withTiming(0.3, pose);
        corpoSalto.value = withRepeat(withSequence(vai(corpoSalto, -90, 320), vai(corpoSalto, 0, 320), vai(corpoSalto, 0, 160)), -1);
        corpoX.value = withRepeat(withSequence(vai(corpoX, 0.96, 320), vai(corpoX, 1.07, 320), vai(corpoX, 1, 160)), -1);
        corpoY.value = withRepeat(withSequence(vai(corpoY, 1.05, 320), vai(corpoY, 0.92, 320), vai(corpoY, 1, 160)), -1);
        lacoGiro.value = withRepeat(withSequence(vai(lacoGiro, 14, 320), vai(lacoGiro, -14, 240), vai(lacoGiro, 0, 240)), -1);
        break;
    }
    return () => todos.forEach((valor) => cancelAnimation(valor));
    // Shared values are stable; only the state restarts the motion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  const corpo = useAnimatedStyle(() => ({
    transform: [
      { translateY: corpoSalto.value * k },
      { rotate: `${corpoGiro.value}deg` },
      { scaleX: corpoX.value },
      { scaleY: corpoY.value },
    ],
  }));
  const olhos = useAnimatedStyle(() => ({
    transform: [{ translateX: olhosDX.value * k }, { translateY: olhosDY.value * k }],
  }));
  const olho = useAnimatedStyle(() => ({ transform: [{ scaleX: olhoX.value }, { scaleY: olhoY.value }] }));
  const laco = useAnimatedStyle(() => ({
    transform: [{ rotate: `${lacoGiro.value}deg` }, { scaleX: lacoX.value }, { scaleY: lacoY.value }],
  }));
  const pontos = useAnimatedStyle(() => ({ opacity: pontosVisiveis.value }));

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: tamanho, height: tamanho }}
    >
      <Animated.View style={[cheia, { transformOrigin: pivo(PIVOS.corpo) }, corpo]}>
        <Camada tamanho={tamanho}>
          <Path d={CORPO} fill="#fff" stroke="#e3e6ea" strokeWidth={4} />
        </Camada>
        <Animated.View style={[cheia, olhos]}>
          <Animated.View style={[cheia, { transformOrigin: pivo(PIVOS.olhoEsquerdo) }, olho]}>
            <Camada tamanho={tamanho}>
              <Path d={OLHO_ESQUERDO} fill="#000" />
            </Camada>
          </Animated.View>
          <Animated.View style={[cheia, { transformOrigin: pivo(PIVOS.olhoDireito) }, olho]}>
            <Camada tamanho={tamanho}>
              <Path d={OLHO_DIREITO} fill="#000" />
            </Camada>
          </Animated.View>
        </Animated.View>
        <Animated.View style={[cheia, { transformOrigin: pivo(PIVOS.laco) }, laco]}>
          <Camada tamanho={tamanho}>
            <Path d={LACO} fill={VERDE} />
          </Camada>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[cheia, pontos]}>
        <Ponto tamanho={tamanho} ponto={PONTOS[0]} salto={ponto1} />
        <Ponto tamanho={tamanho} ponto={PONTOS[1]} salto={ponto2} />
        <Ponto tamanho={tamanho} ponto={PONTOS[2]} salto={ponto3} />
      </Animated.View>
    </View>
  );
}
