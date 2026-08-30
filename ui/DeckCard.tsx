import { Image, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import Plus from "lucide-react-native/icons/plus";
import Users from "lucide-react-native/icons/users";
import { Text } from "./Text";
import { colors, elevation, gradients, motion, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";
import { Deck } from "../types/game";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface DeckCardProps {
    deck: Deck;
    wordCount: number;
    selected: boolean;
    onPress: () => void;
    width: number;
    height: number;
}

/**
 * La tarjeta de mazo del carrusel.
 *
 * El mazo elegido se ilumina y crece; el resto se apaga y se achica. La
 * diferencia es fuerte a propósito: es la única decisión que se toma en la
 * pantalla de inicio y tiene que ser obvia cuál está activa.
 */
export function DeckCard({ deck, wordCount, selected, onPress, width, height }: DeckCardProps) {
    const haptics = useHaptics();
    const press = useSharedValue(0);

    const animated = useAnimatedStyle(() => ({
        transform: [{ scale: withSpring((selected ? 1 : 0.94) - press.value * 0.02, motion.spring) }],
        opacity: withSpring(selected ? 1 : 0.55, motion.spring),
    }));

    const isImage = deck.icon.startsWith("file://") || deck.icon.startsWith("http");

    return (
        <AnimatedPressable
            onPress={() => {
                haptics.medium();
                onPress();
            }}
            onPressIn={() => (press.value = 1)}
            onPressOut={() => (press.value = 0)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${deck.name}, ${wordCount} palabras, dificultad ${deck.difficulty}`}
            style={[{ width, height }, styles.card, selected && elevation.glow, animated]}
        >
            <LinearGradient
                colors={selected ? gradients.accentVivid : (["#1A1A26", "#101018"] as const)}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            {/* Brillo diagonal: da volumen sin agregar otro color. */}
            <LinearGradient
                colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.7, y: 0.9 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
            />

            <View style={styles.body}>
                <View style={styles.iconWell}>
                    {isImage ? (
                        <Image source={{ uri: deck.icon }} style={styles.iconImage} resizeMode="cover" />
                    ) : (
                        <Text style={styles.emoji}>{deck.icon}</Text>
                    )}
                </View>

                <View>
                    <Text variant="label" tone={selected ? "onAccent" : "accent"} style={styles.difficulty}>
                        {deck.difficulty}
                    </Text>
                    <Text
                        variant="display"
                        tone={selected ? "onAccent" : "default"}
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        style={styles.name}
                    >
                        {deck.name}
                    </Text>

                    <View style={styles.footer}>
                        <View style={[styles.pill, selected ? styles.pillOnAccent : styles.pillGlass]}>
                            <Users size={13} color={selected ? colors.textOnAccent : colors.textMuted} />
                            <Text variant="small" tone={selected ? "onAccent" : "muted"} style={styles.pillText}>
                                {wordCount} palabras
                            </Text>
                        </View>
                        {deck.audience ? (
                            <Text
                                variant="small"
                                tone={selected ? "onAccent" : "faint"}
                                numberOfLines={2}
                                style={styles.audience}
                            >
                                {deck.audience}
                            </Text>
                        ) : null}
                    </View>
                </View>
            </View>
        </AnimatedPressable>
    );
}

/** El hueco al final del carrusel para crear un mazo propio. */
export function NewDeckCard({
    onPress,
    width,
    height,
}: {
    onPress: () => void;
    width: number;
    height: number;
}) {
    const haptics = useHaptics();
    return (
        <Pressable
            onPress={() => {
                haptics.medium();
                onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel="Crear un mazo nuevo"
            style={({ pressed }) => [
                { width, height },
                styles.newCard,
                pressed && { backgroundColor: colors.surfacePressed },
            ]}
        >
            <View style={styles.newIcon}>
                <Plus size={30} color={colors.accentBright} />
            </View>
            <Text variant="heading" tone="accent" center style={styles.newLabel}>
                Crear mazo
            </Text>
            <Text variant="small" tone="faint" center style={styles.newHint}>
                Con los chistes internos del grupo
            </Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: radius.xxl,
        overflow: "hidden",
        // El fondo define el contorno del que Android saca la sombra: sin
        // esto el resplandor sale cuadrado detrás de un borde redondeado.
        backgroundColor: colors.accentDeep,
    },
    body: { flex: 1, padding: space.xl, justifyContent: "space-between" },
    iconWell: {
        width: 78,
        height: 78,
        borderRadius: radius.lg,
        backgroundColor: "rgba(255,255,255,0.12)",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    iconImage: { width: 78, height: 78 },
    emoji: { fontSize: 42, lineHeight: 50 },
    difficulty: { marginBottom: space.xs },
    name: { marginBottom: space.md },
    footer: { gap: space.sm },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: space.xs,
        paddingHorizontal: space.md,
        paddingVertical: 6,
        borderRadius: radius.pill,
    },
    pillGlass: { backgroundColor: colors.surfaceStrong },
    pillOnAccent: { backgroundColor: "rgba(0,0,0,0.18)" },
    pillText: { marginLeft: 2 },
    audience: { paddingRight: space.sm },
    newCard: {
        borderRadius: radius.xxl,
        borderWidth: 2,
        borderStyle: "dashed",
        borderColor: colors.hairlineStrong,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
        padding: space.xl,
    },
    newIcon: {
        width: 68,
        height: 68,
        borderRadius: radius.pill,
        backgroundColor: colors.accentSoft,
        alignItems: "center",
        justifyContent: "center",
    },
    newLabel: { marginTop: space.lg },
    newHint: { marginTop: space.xs },
});
