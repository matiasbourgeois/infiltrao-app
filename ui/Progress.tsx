import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
    ReduceMotion,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from "react-native-reanimated";
import { colors, gradients, motion, radius } from "../theme/tokens";

export interface ProgressProps {
    /** De 0 a 1. */
    value: number;
    label: string;
    /** Para el lector de pantalla: "3 de 8". */
    now?: number;
    total?: number;
}

/** Barra de avance, para el paso a paso de la revelación de roles. */
export function Progress({ value, label, now, total }: ProgressProps) {
    const width = useSharedValue(value);

    useEffect(() => {
        width.value = withSpring(value, { ...motion.springSoft, reduceMotion: ReduceMotion.System });
    }, [value, width]);

    const animated = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, width.value)) * 100}%` }));

    return (
        <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityLabel={label}
            accessibilityValue={now !== undefined && total !== undefined ? { min: 1, max: total, now } : undefined}
        >
            <Animated.View style={[styles.fill, animated]}>
                <LinearGradient
                    colors={gradients.accentVivid}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                />
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    track: {
        height: 5,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceStrong,
        overflow: "hidden",
    },
    fill: { height: "100%", borderRadius: radius.pill, overflow: "hidden" },
});
