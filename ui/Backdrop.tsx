import { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import { colors, gradients } from "../theme/tokens";

/** Cuántos anillos forman cada mancha. Más anillos, transición más suave. */
const RINGS = 6;

/**
 * El fondo de toda la app.
 *
 * Dos manchas de color muy difusas se mueven despacio detrás del contenido. A
 * esta opacidad no se leen como formas: se leen como que el negro tiene
 * profundidad, que es justo lo que evita que una app oscura se sienta plana.
 *
 * Cada mancha son anillos concéntricos y no un círculo sólido. Un círculo de un
 * solo color deja un canto duro: por más velo que se le ponga encima, un velo
 * uniforme baja el contraste del borde pero no lo difumina, y sobre OLED en una
 * habitación a oscuras —que es donde se juega— esa costura curva se ve. Con
 * anillos, cada escalón es de 2,5% de opacidad y el ojo lo lee como niebla.
 * Es la forma barata de un degradado radial, que expo-linear-gradient no tiene.
 *
 * La animación corre en el hilo de UI y `withRepeat` ya consulta por su cuenta
 * la preferencia de "reducir movimiento" del sistema: si está activa, se queda
 * quieto en la posición inicial.
 */
export function Backdrop({ still = false, tint = "accent" }: { still?: boolean; tint?: "accent" | "warn" }) {
    const { width, height } = useWindowDimensions();
    const drift = useSharedValue(0);

    useEffect(() => {
        if (still) return;
        drift.value = withRepeat(
            withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.quad) }),
            -1,
            true
        );
    }, [drift, still]);

    const blobA = useAnimatedStyle(() => ({
        transform: [
            { translateX: -width * 0.3 + drift.value * width * 0.3 },
            { translateY: -height * 0.12 + drift.value * height * 0.12 },
            { scale: 1 + drift.value * 0.2 },
        ],
    }));

    const blobB = useAnimatedStyle(() => ({
        transform: [
            { translateX: width * 0.3 - drift.value * width * 0.25 },
            { translateY: height * 0.55 - drift.value * height * 0.15 },
            { scale: 1.15 - drift.value * 0.15 },
        ],
    }));

    const size = Math.max(width, height) * 0.85;

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <LinearGradient colors={gradients.night} style={StyleSheet.absoluteFill} />
            <Glow size={size} color={tint === "warn" ? colors.warn : colors.accent} style={blobA} />
            <Glow size={size * 0.85} color={colors.accentDeep} style={blobB} />
        </View>
    );
}

/** Una mancha: anillos concéntricos que se desvanecen hacia afuera. */
function Glow({
    size,
    color,
    style,
}: {
    size: number;
    color: string;
    style: ReturnType<typeof useAnimatedStyle>;
}) {
    return (
        <Animated.View style={[styles.glow, { width: size, height: size }, style]}>
            {Array.from({ length: RINGS }, (_, i) => {
                // El anillo más chico es el más opaco; hacia afuera se apagan.
                const scale = 0.3 + (i / (RINGS - 1)) * 0.7;
                const ringSize = size * scale;
                return (
                    <View
                        key={i}
                        style={{
                            position: "absolute",
                            width: ringSize,
                            height: ringSize,
                            borderRadius: ringSize / 2,
                            backgroundColor: color,
                            opacity: 0.025,
                        }}
                    />
                );
            })}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    glow: { position: "absolute", alignItems: "center", justifyContent: "center" },
});
