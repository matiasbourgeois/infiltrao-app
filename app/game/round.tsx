import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useKeepAwake } from "expo-keep-awake";
import Animated, {
    FadeIn,
    FadeInDown,
    FadeOut,
    ZoomIn,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
    ReduceMotion,
} from "react-native-reanimated";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Eye from "lucide-react-native/icons/eye";
import Megaphone from "lucide-react-native/icons/megaphone";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Surface } from "../../ui/Surface";
import { colors, elevation, gradients, motion, radius, space } from "../../theme/tokens";
import { alive } from "../../game/engine";

export default function GameRound() {
    const ready = useGameGuard("playing");
    useAbandonGame();
    // El celular queda sobre la mesa haciendo de reloj: si se apaga la pantalla,
    // alguien tiene que desbloquearlo para ver cuánto queda.
    useKeepAwake();

    const players = useGameStore((s) => s.players);
    const timerSeconds = useGameStore((s) => s.timerSeconds);
    const roundNumber = useGameStore((s) => s.roundNumber);
    const startingPlayerId = useGameStore((s) => s.startingPlayerId);
    const haptics = useHaptics();

    // El "olvidadizo" ya no es una grilla que muestra el rol de cualquiera con
    // un toque: hay que confirmar la identidad primero.
    const [peekId, setPeekId] = useState<number | null>(null);
    const [peekConfirmed, setPeekConfirmed] = useState(false);

    const isOver = timerSeconds === 0;
    const isExpiring = timerSeconds <= 30;

    /**
     * Avisa por vibración en la cuenta regresiva y al terminar.
     *
     * El celular queda sobre la mesa haciendo de reloj, así que nadie lo está
     * mirando: antes llegaba a 0:00 y no pasaba absolutamente nada.
     */
    useEffect(() => {
        if (timerSeconds === 0) haptics.warning();
        else if (timerSeconds <= 10) haptics.light();
    }, [timerSeconds, haptics]);

    // El reloj late en los últimos treinta segundos. Es la única animación de
    // la pantalla, y arranca justo cuando hay que mirarlo.
    const pulse = useSharedValue(1);
    useEffect(() => {
        if (!isExpiring || isOver) {
            pulse.value = withTiming(1, { duration: motion.quick });
            return;
        }
        pulse.value = withRepeat(
            withSequence(
                withTiming(1.035, { duration: 480, reduceMotion: ReduceMotion.System }),
                withTiming(1, { duration: 480, reduceMotion: ReduceMotion.System })
            ),
            -1,
            false
        );
    }, [isExpiring, isOver, pulse]);

    const clockStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

    if (!ready) return null;

    const inPlay = alive(players);
    const starter = players.find((p) => p.id === startingPlayerId);
    const peekPlayer = players.find((p) => p.id === peekId) ?? null;

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
    };

    const closePeek = () => {
        setPeekId(null);
        setPeekConfirmed(false);
    };

    return (
        <Screen tint={isExpiring ? "warn" : "accent"}>
            <Animated.View entering={FadeInDown.duration(motion.base)} style={styles.clockWrap}>
                <Animated.View style={[styles.clock, isExpiring ? elevation.glowWarn : elevation.glow, clockStyle]}>
                    <LinearGradient
                        colors={isExpiring ? gradients.warn : gradients.accentVivid}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                    />
                    <Text variant="label" tone="onAccent">
                        {isOver ? "Se acabó el tiempo" : "Tiempo restante"}
                    </Text>
                    <Text
                        variant="numeric"
                        tone="onAccent"
                        accessibilityLabel={`Tiempo restante: ${formatTime(timerSeconds)}`}
                        accessibilityLiveRegion={isOver ? "assertive" : "none"}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={styles.clockDigits}
                    >
                        {formatTime(timerSeconds)}
                    </Text>
                    {roundNumber > 1 && (
                        <Text variant="label" tone="onAccent" style={styles.roundTag}>
                            Ronda {roundNumber}
                        </Text>
                    )}
                </Animated.View>

                {starter && (
                    <View style={styles.starter}>
                        <Megaphone size={13} color={colors.accentBright} />
                        <Text variant="small" tone="accent">
                            Empieza {starter.name}
                        </Text>
                    </View>
                )}
            </Animated.View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <Animated.View entering={FadeInDown.delay(80).duration(motion.base)}>
                    <Surface>
                        <Text variant="label" tone="accent">
                            Cómo sigue
                        </Text>
                        <Text variant="body" tone="muted" style={styles.rules}>
                            Cada uno dice <Text variant="bodyStrong">una sola palabra</Text> relacionada con la clave,
                            sin repetir las que ya dijeron. El Infiltrao no la conoce y tiene que disimular. Cuando
                            termine la vuelta, debatan y voten.
                        </Text>
                    </Surface>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(140).duration(motion.base)} style={styles.peekBlock}>
                    <Text variant="heading">¿Te olvidaste la palabra?</Text>
                    <Text variant="small" tone="muted" style={styles.peekHint}>
                        Tocá tu nombre. Te va a pedir que confirmes que sos vos antes de mostrarte nada.
                    </Text>

                    <View style={styles.peekGrid}>
                        {inPlay.map((player) => (
                            <Pressable
                                key={player.id}
                                onPress={() => {
                                    haptics.light();
                                    setPeekId(player.id);
                                    setPeekConfirmed(false);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel={`Recordar la palabra de ${player.name}`}
                                style={({ pressed }) => [styles.peekCell, pressed && styles.peekCellPressed]}
                            >
                                <Text variant="bodyStrong" numberOfLines={1} style={styles.peekName}>
                                    {player.name}
                                </Text>
                                <Eye size={17} color={colors.textFaint} />
                            </Pressable>
                        ))}
                    </View>
                </Animated.View>
            </ScrollView>

            <View style={styles.footer}>
                <Button
                    label="Ir a votar"
                    variant={isOver ? "warn" : "primary"}
                    onPress={() => {
                        haptics.medium();
                        router.replace("/game/vote");
                    }}
                    icon={<ArrowRight size={19} color={colors.textOnAccent} />}
                />
            </View>

            <Modal
                visible={peekPlayer !== null}
                transparent
                animationType="none"
                statusBarTranslucent
                navigationBarTranslucent
                onRequestClose={closePeek}
            >
                <Animated.View
                    entering={FadeIn.duration(motion.instant)}
                    exiting={FadeOut.duration(motion.instant)}
                    style={[StyleSheet.absoluteFill, styles.scrim]}
                >
                    <Pressable style={StyleSheet.absoluteFill} onPress={closePeek} accessibilityLabel="Cerrar" />
                </Animated.View>

                <View style={styles.peekCenter} pointerEvents="box-none">
                    <Animated.View entering={ZoomIn.springify().damping(18)} style={styles.peekCard}>
                        {!peekConfirmed ? (
                            <>
                                <Text variant="label" tone="muted" center>
                                    Confirmá que sos
                                </Text>
                                <Text variant="title" center numberOfLines={2} adjustsFontSizeToFit style={styles.peekWho}>
                                    {peekPlayer?.name.toUpperCase()}
                                </Text>
                                {/* Antes esto decía "vas a ver su rol y su palabra":
                                    le anunciaba el premio a quien tocara el nombre
                                    de otro. */}
                                <Text variant="small" tone="muted" center style={styles.peekWarn}>
                                    Si no sos vos, cancelá. La mesa te está viendo.
                                </Text>
                                <View style={styles.peekActions}>
                                    <Button
                                        label="Sí, soy yo"
                                        size="md"
                                        onPress={() => {
                                            haptics.heavy();
                                            setPeekConfirmed(true);
                                        }}
                                    />
                                    <Button label="Cancelar" size="md" variant="glass" onPress={closePeek} />
                                </View>
                            </>
                        ) : (
                            <>
                                {/*
                                 * Los dos roles comparten cromática y tamaño. Al
                                 * infiltrado no le hace falta que le repitan que
                                 * lo es: lo que vino a buscar acá es la palabra,
                                 * y él no tiene.
                                 */}
                                <Text variant="label" tone="muted" center>
                                    Tu palabra
                                </Text>
                                <View style={styles.peekWordWell}>
                                    <LinearGradient
                                        colors={gradients.accentVivid}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={StyleSheet.absoluteFill}
                                    />
                                    <Text
                                        variant="title"
                                        tone="onAccent"
                                        center
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                    >
                                        {peekPlayer?.secretWord?.toUpperCase() ?? "NO TENÉS"}
                                    </Text>
                                </View>
                                <View style={styles.peekActions}>
                                    <Button label="Listo, tapar" size="md" onPress={closePeek} />
                                </View>
                            </>
                        )}
                    </Animated.View>
                </View>
            </Modal>
        </Screen>
    );
}

const styles = StyleSheet.create({
    clockWrap: { paddingTop: space.lg, alignItems: "center" },
    clock: {
        alignSelf: "stretch",
        borderRadius: radius.xxl,
        overflow: "hidden",
        // El fondo define el contorno del que Android saca la sombra: sin
        // esto el resplandor sale cuadrado detrás de un borde redondeado.
        backgroundColor: colors.accentDeep,
        alignItems: "center",
        paddingVertical: space.xxl,
        paddingHorizontal: space.xl,
    },
    clockDigits: { marginTop: space.xs },
    roundTag: { marginTop: space.sm, opacity: 0.7 },
    starter: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.xs,
        marginTop: space.lg,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.accentSoft,
    },

    scroll: { paddingTop: space.xl, paddingBottom: space.lg },
    rules: { marginTop: space.sm },

    peekBlock: { marginTop: space.xl },
    peekHint: { marginTop: space.xs, marginBottom: space.lg },
    peekGrid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
    peekCell: {
        width: "48.5%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: space.sm,
        paddingHorizontal: space.lg,
        paddingVertical: space.lg,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
    },
    peekCellPressed: { backgroundColor: colors.surfacePressed },
    peekName: { flex: 1 },

    footer: { paddingTop: space.md, paddingBottom: space.xl },

    scrim: { backgroundColor: colors.scrim },
    peekCenter: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
    peekCard: {
        width: "100%",
        maxWidth: 400,
        borderRadius: radius.xxl,
        backgroundColor: "#15151F",
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairlineStrong,
        padding: space.xl,
    },
    peekWho: { marginTop: space.sm },
    peekWarn: { marginTop: space.sm },
    peekWordWell: {
        marginTop: space.lg,
        borderRadius: radius.lg,
        overflow: "hidden",
        paddingVertical: space.xl,
        paddingHorizontal: space.lg,
        alignItems: "center",
        justifyContent: "center",
        minHeight: 92,
    },
    peekActions: { marginTop: space.xl, gap: space.sm },
});
