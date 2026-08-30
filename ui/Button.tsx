import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Text } from "./Text";
import { colors, elevation, gradients, HIT_SIZE, motion, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

type Variant = "primary" | "warn" | "good" | "danger" | "glass" | "quiet";
type Size = "md" | "lg";

const GRADIENT: Partial<Record<Variant, readonly [string, string]>> = {
    primary: gradients.accentVivid,
    warn: gradients.warn,
    good: gradients.good,
    danger: gradients.danger,
};

const GLOW: Partial<Record<Variant, ViewStyle>> = {
    primary: elevation.glow,
    warn: elevation.glowWarn,
};

/**
 * Fondo opaco por variante, debajo del gradiente.
 *
 * En Android la sombra se dibuja desde el contorno de la vista, y ese contorno
 * sale del fondo: sin uno, el resplandor sale cuadrado detrás de un botón
 * redondeado. Va por variante y no un color único para que el antialiasing del
 * borde no deje un canto de otro color.
 */
const BACKDROP: Partial<Record<Variant, string>> = {
    primary: colors.accentDeep,
    warn: colors.warnDeep,
    good: colors.goodDeep,
    danger: colors.dangerDeep,
};

/** Los gradientes claros llevan texto oscuro; el vidrio, texto claro. */
const LABEL_TONE = {
    primary: "onAccent",
    warn: "onAccent",
    good: "onAccent",
    danger: "onAccent",
    glass: "default",
    quiet: "muted",
} as const;

export interface ButtonProps {
    label: string;
    onPress: () => void;
    variant?: Variant;
    size?: Size;
    icon?: ReactNode;
    disabled?: boolean;
    loading?: boolean;
    style?: StyleProp<ViewStyle>;
    accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
    label,
    onPress,
    variant = "primary",
    size = "lg",
    icon,
    disabled,
    loading,
    style,
    accessibilityLabel,
}: ButtonProps) {
    const haptics = useHaptics();
    const press = useSharedValue(0);
    const inert = disabled || loading;

    // La escala vive en el hilo de UI: el botón responde aunque JS esté ocupado
    // repartiendo roles o arrancando el cronómetro.
    const animated = useAnimatedStyle(() => ({
        transform: [{ scale: withSpring(1 - press.value * 0.035, motion.spring) }],
    }));

    const gradient = GRADIENT[variant];

    return (
        <AnimatedPressable
            onPress={() => {
                haptics.light();
                onPress();
            }}
            onPressIn={() => (press.value = 1)}
            onPressOut={() => (press.value = 0)}
            disabled={inert}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ disabled: !!inert }}
            style={[
                animated,
                size === "lg" ? styles.lg : styles.md,
                styles.base,
                gradient ? { backgroundColor: BACKDROP[variant] } : undefined,
                variant === "glass" && styles.glass,
                variant === "quiet" && styles.quiet,
                gradient ? GLOW[variant] : undefined,
                inert && styles.inert,
                style,
            ]}
        >
            {gradient && (
                <LinearGradient
                    colors={gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />
            )}

            {loading ? (
                <ActivityIndicator color={variant === "glass" || variant === "quiet" ? colors.text : colors.textOnAccent} />
            ) : (
                <View style={styles.row}>
                    {/* El margen va en un View: un `style` sobre el ícono de
                        lucide llega a un Svg que lo ignora. */}
                    {icon && <View style={styles.icon}>{icon}</View>}
                    <Text
                        variant="button"
                        tone={LABEL_TONE[variant]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={styles.label}
                    >
                        {label}
                    </Text>
                </View>
            )}
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    base: {
        borderRadius: radius.lg,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
    },
    lg: { minHeight: 60, paddingHorizontal: space.xl },
    md: { minHeight: HIT_SIZE, paddingHorizontal: space.lg },
    glass: {
        backgroundColor: colors.surfaceStrong,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairlineStrong,
    },
    quiet: { backgroundColor: "transparent" },
    inert: { opacity: 0.4 },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
    icon: { marginRight: space.sm },
    label: { textAlign: "center" },
});
