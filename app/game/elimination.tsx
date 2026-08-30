import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import User from "lucide-react-native/icons/user";
import XCircle from "lucide-react-native/icons/circle-x";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Surface } from "../../ui/Surface";
import { Stat } from "../../ui/Field";
import { colors, elevation, gradients, motion, radius, space } from "../../theme/tokens";
import { civiliansAlive, impostorsAlive } from "../../game/engine";

/**
 * Qué pasó con el voto, entre ronda y ronda.
 *
 * Antes la partida entera se resolvía con un solo voto, así que esta pantalla
 * no existía: o ganabas o perdías al primer toque.
 */
export default function EliminationScreen() {
    const ready = useGameGuard("elimination");
    useAbandonGame();

    const nextRound = useGameStore((s) => s.nextRound);
    const haptics = useHaptics();

    /**
     * Lo que muestra esta pantalla se congela al montar.
     *
     * `router.replace` no navega: encola la acción y el router la despacha en un
     * efecto. O sea que entre que se llama a `nextRound()` —que limpia el
     * eliminado— y que la navegación ocurre, esta pantalla alcanza a
     * re-renderizarse con el estado ya vacío: la tarjeta pasaba de "era
     * infiltrao" a "era del pueblo", con el nombre en blanco, justo a la salida.
     */
    const [snapshot] = useState(() => {
        const { players, lastEliminatedId, lastGuessWasRight } = useGameStore.getState();
        const eliminated = players.find((p) => p.id === lastEliminatedId);
        return {
            name: eliminated?.name ?? "",
            wasImpostor: eliminated?.role === "Impostor",
            guessWasWrong: lastGuessWasRight === false,
            impostors: impostorsAlive(players).length,
            civilians: civiliansAlive(players).length,
        };
    });

    // La navegación es diferida, así que el botón sigue vivo un commit más.
    const advanced = useRef(false);

    if (!ready) return null;

    const next = () => {
        if (advanced.current) return;
        advanced.current = true;
        haptics.medium();
        nextRound();
        router.replace("/game/starting");
    };

    return (
        <Screen still tint={snapshot.wasImpostor ? "accent" : "warn"}>
            <View style={styles.body}>
                <Animated.View
                    entering={ZoomIn.springify().damping(15)}
                    style={[styles.icon, snapshot.wasImpostor ? elevation.glow : elevation.glowWarn]}
                >
                    <LinearGradient
                        colors={snapshot.wasImpostor ? gradients.good : gradients.danger}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                    />
                    {snapshot.wasImpostor ? (
                        <ShieldAlert size={34} color={colors.textOnAccent} />
                    ) : (
                        <User size={34} color={colors.textOnAccent} />
                    )}
                </Animated.View>

                <Animated.View entering={FadeIn.delay(80).duration(motion.base)} style={styles.headline}>
                    <Text variant="label" tone="muted" center>
                        Se fue de la mesa
                    </Text>
                    <Text variant="display" center numberOfLines={2} adjustsFontSizeToFit style={styles.name}>
                        {snapshot.name.toUpperCase()}
                    </Text>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(180).duration(motion.base)}>
                    <View style={[styles.verdict, snapshot.wasImpostor ? styles.verdictGood : styles.verdictBad]}>
                        <Text
                            variant="label"
                            tone={snapshot.wasImpostor ? "good" : "danger"}
                            center
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {snapshot.wasImpostor ? "Era Infiltrao" : "Era del Pueblo"}
                        </Text>
                    </View>
                </Animated.View>

                {snapshot.guessWasWrong && (
                    <Animated.View entering={FadeIn.delay(260).duration(motion.base)} style={styles.missed}>
                        <XCircle size={15} color={colors.textFaint} />
                        <Text variant="small" tone="muted">
                            Arriesgó la palabra y no acertó
                        </Text>
                    </Animated.View>
                )}

                <Animated.View entering={FadeInDown.delay(320).duration(motion.base)} style={styles.counts}>
                    <Surface>
                        <Text variant="label" tone="faint" center>
                            Quedan en la mesa
                        </Text>
                        <View style={styles.statRow}>
                            <Stat value={snapshot.civilians} label="del Pueblo" tone="accent" />
                            <View style={styles.statDivider} />
                            <Stat
                                value={snapshot.impostors}
                                label={snapshot.impostors === 1 ? "Infiltrao" : "Infiltraos"}
                                tone="warn"
                            />
                        </View>
                    </Surface>
                </Animated.View>
            </View>

            <View style={styles.footer}>
                <Button label="Siguiente ronda" onPress={next} />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    body: { flex: 1, alignItems: "center", justifyContent: "center" },
    icon: {
        width: 78,
        height: 78,
        borderRadius: radius.pill,
        overflow: "hidden",
        // El fondo define el contorno del que Android saca la sombra: sin
        // esto el resplandor sale cuadrado detrás de un borde redondeado.
        backgroundColor: colors.accentDeep,
        alignItems: "center",
        justifyContent: "center",
    },
    headline: { marginTop: space.xl, alignItems: "center", alignSelf: "stretch" },
    name: { marginTop: space.sm },
    verdict: {
        marginTop: space.lg,
        paddingHorizontal: space.xl,
        paddingVertical: space.md,
        borderRadius: radius.pill,
        borderWidth: StyleSheet.hairlineWidth * 2,
    },
    verdictGood: { backgroundColor: colors.goodSoft, borderColor: colors.good },
    verdictBad: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
    missed: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.lg },
    counts: { alignSelf: "stretch", marginTop: space.xxl },
    statRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: space.lg },
    statDivider: { width: StyleSheet.hairlineWidth * 2, height: 42, backgroundColor: colors.hairline },
    footer: { paddingBottom: space.xl },
});
