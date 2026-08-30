import { ReactNode } from "react";
import { Pressable, StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Text } from "./Text";
import { colors, gradients, HIT_SIZE, motion, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface ChoiceProps {
    label: string;
    selected: boolean;
    onPress: () => void;
    disabled?: boolean;
    /** Texto chico debajo, para explicar por qué una opción no está. */
    hint?: string;
    style?: StyleProp<ViewStyle>;
    accessibilityLabel?: string;
}

/**
 * La celda seleccionable: cantidad de jugadores, infiltraos, duración.
 *
 * Cuando está elegida se llena con el gradiente del acento; cuando no, es
 * vidrio. La diferencia tiene que leerse de un vistazo desde el otro lado de
 * la mesa, porque esto se configura entre varios.
 */
export function Choice({ label, selected, onPress, disabled, hint, style, accessibilityLabel }: ChoiceProps) {
    const haptics = useHaptics();
    const press = useSharedValue(0);

    const animated = useAnimatedStyle(() => ({
        transform: [{ scale: withSpring(1 - press.value * 0.05, motion.spring) }],
    }));

    return (
        <AnimatedPressable
            onPress={() => {
                haptics.light();
                onPress();
            }}
            onPressIn={() => (press.value = 1)}
            onPressOut={() => (press.value = 0)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ selected, disabled: !!disabled }}
            style={[styles.base, selected && styles.selected, disabled && styles.disabled, animated, style]}
        >
            {selected && (
                <LinearGradient
                    colors={gradients.accentVivid}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />
            )}
            <View style={styles.inner}>
                <Text
                    variant="bodyStrong"
                    tone={selected ? "onAccent" : "muted"}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    center
                >
                    {label}
                </Text>
                {hint ? (
                    <Text variant="small" tone={selected ? "onAccent" : "faint"} center style={styles.hint}>
                        {hint}
                    </Text>
                ) : null}
            </View>
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    base: {
        minHeight: HIT_SIZE,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
    },
    selected: { borderColor: "transparent" },
    disabled: { opacity: 0.35 },
    inner: { paddingHorizontal: space.md, paddingVertical: space.sm, alignItems: "center" },
    hint: { marginTop: 2 },
});
