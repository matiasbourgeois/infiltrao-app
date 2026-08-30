import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import Skull from "lucide-react-native/icons/skull";
import Trophy from "lucide-react-native/icons/trophy";
import { useGameStore } from "../../store/useGameStore";
import { useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Surface } from "../../ui/Surface";
import { colors, elevation, gradients, motion, radius, space } from "../../theme/tokens";

/**
 * La revelación final.
 *
 * Antes esto no existía: la app decía quién ganó y nada más. Si el Pueblo
 * perdía, el grupo nunca se enteraba de quién lo había engañado ni cuál era la
 * palabra, que es justamente el momento por el que se juega.
 */
export default function ResultScreen() {
    const ready = useGameGuard("result");

    const resetGame = useGameStore((s) => s.resetGame);
    const startGame = useGameStore((s) => s.startGame);
    const haptics = useHaptics();

    /**
     * El parte de la partida se congela al montar.
     *
     * `dismissAll` y `replace` no navegan: encolan la acción y el router la
     * despacha en un efecto. Entre eso y `resetGame()`, la pantalla alcanzaba a
     * re-renderizarse con la partida ya borrada, y el encabezado se daba vuelta
     * justo a la salida.
     */
    const [snapshot] = useState(() => {
        const { players, winner, secretWord, lastGuessWasRight, scores, gamesPlayed } = useGameStore.getState();
        return {
            civilWin: winner === "Civiles",
            secretWord,
            guessedRight: lastGuessWasRight === true,
            impostors: players.filter((p) => p.role === "Impostor"),
            ranking: [...scores].sort((a, b) => b.points - a.points),
            gamesPlayed,
        };
    });

    const leaving = useRef(false);

    const goHome = useCallback(() => {
        if (leaving.current) return;
        leaving.current = true;
        router.dismissAll();
        resetGame();
    }, [resetGame]);

    // La partida terminó: atrás equivale a volver al inicio. Va antes del early
    // return: los hooks tienen que correr en el mismo orden en cada render.
    useEffect(() => {
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            goHome();
            return true;
        });
        return () => subscription.remove();
    }, [goHome]);

    if (!ready) return null;

    const { civilWin, secretWord, guessedRight, impostors, ranking, gamesPlayed } = snapshot;

    /** Revancha de verdad: mismo mazo, misma mesa, un solo toque. */
    const rematch = () => {
        if (leaving.current) return;
        haptics.success();
        if (startGame()) {
            // La traba se pone recién acá: puesta antes, el goHome de abajo se
            // auto-cancelaba y la pantalla quedaba congelada.
            leaving.current = true;
            router.replace("/game/role-reveal");
        } else {
            goHome();
        }
    };

    return (
        <Screen tint={civilWin ? "accent" : "warn"}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.crest}>
                    <View style={[styles.medal, civilWin ? elevation.glow : elevation.glowWarn]}>
                        <LinearGradient
                            colors={civilWin ? gradients.accentVivid : gradients.warn}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                        />
                        {civilWin ? (
                            <Trophy size={40} color={colors.textOnAccent} />
                        ) : (
                            <Skull size={40} color={colors.textOnAccent} />
                        )}
                    </View>

                    <Text variant="label" tone="muted" center style={styles.resultLabel}>
                        Resultado final
                    </Text>
                    <Text
                        variant="display"
                        tone={civilWin ? "accent" : "warn"}
                        center
                        numberOfLines={2}
                        adjustsFontSizeToFit
                    >
                        {civilWin
                            ? "¡GANÓ EL PUEBLO!"
                            : impostors.length === 1
                              ? "¡GANÓ EL INFILTRAO!"
                              : "¡GANARON LOS INFILTRAOS!"}
                    </Text>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(220).duration(motion.base)} style={styles.block}>
                    <Surface>
                        <Text variant="label" tone="faint" center>
                            La palabra era
                        </Text>
                        <Text
                            variant="title"
                            center
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={styles.secretWord}
                        >
                            {secretWord?.toUpperCase()}
                        </Text>
                    </Surface>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(340).duration(motion.base)} style={styles.block}>
                    <Surface>
                        <Text variant="label" tone="faint" center>
                            {impostors.length === 1 ? "El Infiltrao era" : "Los Infiltraos eran"}
                        </Text>
                        <View style={styles.impostors}>
                            {impostors.map((p) => (
                                <View key={p.id} style={styles.impostorChip}>
                                    <Text variant="bodyStrong" tone="warn">
                                        {p.name}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </Surface>
                </Animated.View>

                {guessedRight && (
                    <Animated.View entering={FadeIn.delay(440).duration(motion.base)} style={styles.block}>
                        <View style={styles.twist}>
                            <Text variant="small" tone="warn" center>
                                {impostors.length === 1
                                    ? "Lo descubrieron, pero adivinó la palabra y se llevó la partida igual."
                                    : "Lo descubrieron, pero adivinó la palabra y se llevaron la partida igual."}
                            </Text>
                        </View>
                    </Animated.View>
                )}

                {ranking.length > 0 && (
                    <Animated.View entering={FadeInDown.delay(520).duration(motion.base)} style={styles.block}>
                        <Surface>
                            <Text variant="label" tone="faint" center>
                                Marcador · {gamesPlayed} {gamesPlayed === 1 ? "partida" : "partidas"}
                            </Text>
                            <View style={styles.ranking}>
                                {ranking.map((row, i) => (
                                    <View
                                        key={row.name}
                                        style={[styles.rankRow, i < ranking.length - 1 && styles.rankRowBorder]}
                                    >
                                        <Text variant="body" numberOfLines={1} style={styles.rankName}>
                                            {row.name}
                                        </Text>
                                        <Text variant="bodyStrong" tone="accent" style={styles.rankPoints}>
                                            {row.points}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </Surface>
                    </Animated.View>
                )}

                <Animated.View entering={FadeInDown.delay(620).duration(motion.base)} style={styles.actions}>
                    {/* Antes decía "OTRA PARTIDA" y te dejaba en la home, con el
                        mazo y los nombres para volver a cargar. */}
                    <Button label="Revancha" onPress={rematch} />
                    <Button label="Volver al inicio" variant="glass" size="md" onPress={goHome} />
                </Animated.View>
            </ScrollView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingTop: space.xl, paddingBottom: space.xxl },
    crest: { alignItems: "center" },
    medal: {
        width: 92,
        height: 92,
        borderRadius: radius.pill,
        overflow: "hidden",
        // El fondo define el contorno del que Android saca la sombra: sin
        // esto el resplandor sale cuadrado detrás de un borde redondeado.
        backgroundColor: colors.accentDeep,
        alignItems: "center",
        justifyContent: "center",
    },
    resultLabel: { marginTop: space.xl, marginBottom: space.sm },
    block: { marginTop: space.lg },
    secretWord: { marginTop: space.sm },
    impostors: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: space.sm,
        marginTop: space.lg,
    },
    impostorChip: {
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.warnSoft,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.warn,
    },
    twist: {
        padding: space.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.warnSoft,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.warn,
    },
    ranking: { marginTop: space.md },
    rankRow: { flexDirection: "row", alignItems: "center", paddingVertical: space.md },
    rankRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth * 2, borderBottomColor: colors.hairline },
    rankName: { flex: 1, marginRight: space.md },
    rankPoints: { fontVariant: ["tabular-nums"] },
    actions: { marginTop: space.xxl, gap: space.sm },
});
