import { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
    Easing,
    ReduceMotion,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import { colors, gradients } from "../theme/tokens";

/**
 * El fondo de toda la app.
 *
 * Dos manchas de color muy difusas que se mueven despacio detrás del contenido.
 * A esta opacidad no se leen como formas: se leen como que el negro tiene
 * profundidad, que es justo lo que evita que una app oscura se sienta plana.
 *
 * La animación corre en el hilo de UI (Reanimated) y respeta la preferencia de
 * "reducir movimiento" del sistema. Se puede apagar con `still` para las
 * pantallas donde el movimiento distrae — la de revelar el rol, sobre todo.
 */
export function Backdrop({ still = false, tint = "accent" }: { still?: boolean; tint?: "accent" | "warn" }) {
    const { width, height } = useWindowDimensions();
    const drift = useSharedValue(0);

    useEffect(() => {
        if (still) return;
        drift.value = withRepeat(
            withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }),
            -1,
            true
        );
    }, [drift, still]);

    const blobA = useAnimatedStyle(() => ({
        transform: [
            { translateX: -width * 0.25 + drift.value * width * 0.3 },
            { translateY: -height * 0.1 + drift.value * height * 0.12 },
            { scale: 1 + drift.value * 0.25 },
        ],
    }));

    const blobB = useAnimatedStyle(() => ({
        transform: [
            { translateX: width * 0.3 - drift.value * width * 0.25 },
            { translateY: height * 0.55 - drift.value * height * 0.15 },
            { scale: 1.2 - drift.value * 0.2 },
        ],
    }));

    const size = Math.max(width, height) * 0.9;
    const glow = tint === "warn" ? colors.warn : colors.accent;

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <LinearGradient colors={gradients.night} style={StyleSheet.absoluteFill} />

            <Animated.View
                style={[
                    styles.blob,
                    { width: size, height: size, borderRadius: size / 2, backgroundColor: glow },
                    blobA,
                ]}
            />
            <Animated.View
                style={[
                    styles.blob,
                    { width: size * 0.8, height: size * 0.8, borderRadius: size / 2, backgroundColor: colors.accentDeep },
                    blobB,
                ]}
            />

            {/*
             * Un velo por encima de las manchas. Sin esto los bordes de los
             * círculos se notan como círculos; con esto quedan como niebla.
             */}
            <LinearGradient
                colors={["rgba(8,8,12,0.55)", "rgba(8,8,12,0.88)"]}
                style={StyleSheet.absoluteFill}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    blob: { position: "absolute", opacity: 0.28 },
});
