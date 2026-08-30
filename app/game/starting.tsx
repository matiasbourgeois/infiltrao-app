import { useCallback, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import Megaphone from "lucide-react-native/icons/megaphone";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { colors, motion, radius, space } from "../../theme/tokens";

/** Cuánto esperamos si nadie toca. Antes eran 2s y no alcanzaba ni a leerse. */
const AUTO_ADVANCE_MS = 9000;

export default function StartingScreen() {
    const ready = useGameGuard(["reveal", "starting"]);
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const startingPlayerId = useGameStore((s) => s.startingPlayerId);
    const roundNumber = useGameStore((s) => s.roundNumber);

    // La navegación es asíncrona, así que entre que alguien toca el botón y la
    // pantalla se desmonta el temporizador todavía puede dispararse y arrancar
    // la ronda por segunda vez, reiniciando el reloj.
    const advanced = useRef(false);

    const advance = useCallback(() => {
        if (advanced.current) return;
        advanced.current = true;
        useGameStore.getState().beginRound();
        router.replace("/game/round");
    }, []);

    useEffect(() => {
        if (!ready) return;
        const timer = setTimeout(advance, AUTO_ADVANCE_MS);
        return () => clearTimeout(timer);
    }, [ready, advance]);

    if (!ready) return null;

    const starter = players.find((p) => p.id === startingPlayerId);

    return (
        <Screen>
            <View style={styles.body}>
                <Animated.View entering={ZoomIn.springify().damping(16)} style={styles.icon}>
                    <Megaphone size={30} color={colors.accentBright} />
                </Animated.View>

                {roundNumber > 1 && (
                    <Animated.View entering={FadeIn.duration(motion.base)} style={styles.roundPill}>
                        <Text variant="label" tone="muted">
                            Ronda {roundNumber}
                        </Text>
                    </Animated.View>
                )}

                <Animated.View entering={FadeIn.delay(80).duration(motion.base)} style={styles.headline}>
                    <Text variant="label" tone="muted" center>
                        El debate arranca con
                    </Text>
                    <Text
                        variant="display"
                        tone="accent"
                        center
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        style={styles.name}
                    >
                        {starter?.name ?? "Jugador 1"}
                    </Text>
                </Animated.View>

                <Animated.View entering={FadeIn.delay(180).duration(motion.base)}>
                    <Text variant="body" tone="muted" center style={styles.hint}>
                        Decí una palabra relacionada con la clave. Después sigue el de tu izquierda.
                    </Text>
                </Animated.View>
            </View>

            <View style={styles.footer}>
                <Button label="Empezar" onPress={advance} />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    body: { flex: 1, alignItems: "center", justifyContent: "center" },
    icon: {
        width: 76,
        height: 76,
        borderRadius: radius.pill,
        backgroundColor: colors.accentSoft,
        alignItems: "center",
        justifyContent: "center",
    },
    roundPill: {
        marginTop: space.xl,
        paddingHorizontal: space.lg,
        paddingVertical: space.xs,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceStrong,
    },
    headline: { marginTop: space.xl, alignItems: "center", alignSelf: "stretch" },
    name: { marginTop: space.sm },
    hint: { marginTop: space.xl, paddingHorizontal: space.lg },
    footer: { paddingBottom: space.xl },
});
