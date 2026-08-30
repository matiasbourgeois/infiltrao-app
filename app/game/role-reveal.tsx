import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Progress } from "../../ui/Progress";
import { RevealCard } from "../../ui/RevealCard";
import { colors, motion, space } from "../../theme/tokens";

export default function RoleReveal() {
    const ready = useGameGuard("reveal");
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const revealOrder = useGameStore((s) => s.revealOrder);
    const currentPlayerIndex = useGameStore((s) => s.currentPlayerIndex);
    const nextPlayer = useGameStore((s) => s.nextPlayer);
    const haptics = useHaptics();

    /**
     * Un solo toque para ver qué te tocó.
     *
     * Antes había dos: uno para confirmar "soy yo" y otro para destapar la
     * carta. El traspaso ya lo cierra el jugador anterior cuando toca "pasar el
     * celu", así que confirmar de nuevo era pedir lo mismo dos veces.
     */
    const [revealed, setRevealed] = useState(false);

    /**
     * Si la app pierde el foco, la carta se vuelve a tapar.
     *
     * Pasa todo el tiempo: se bloquea la pantalla sola, o alguien toca el botón
     * de inicio sin querer. Al volver, el rol quedaba a la vista de quien
     * agarrara el teléfono. Si ya estaba tapada no cambia nada, así que no hace
     * falta preguntar.
     *
     * Sólo aplica en este momento del juego: en el resto de las pantallas no hay
     * nada oculto que proteger.
     */
    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => {
            if (state !== "active") setRevealed(false);
        });
        return () => subscription.remove();
    }, []);

    /**
     * Un segundo golpe cuando la carta pasa el perfil.
     *
     * El desbloqueo se siente en dos tiempos, como el de un teléfono: uno al
     * apoyar el dedo y otro cuando cede. Se cancela solo si la carta se vuelve a
     * tapar antes —al pasar la app a segundo plano, por ejemplo—, así no llega
     * una vibración suelta cuando ya no hay nada que festejar.
     */
    useEffect(() => {
        if (!revealed) return;
        const timeout = setTimeout(() => haptics.medium(), 200);
        return () => clearTimeout(timeout);
    }, [revealed, haptics]);

    if (!ready) return null;

    // El índice recorre el orden sorteado, no la lista de nombres.
    const playerId = revealOrder[currentPlayerIndex] ?? currentPlayerIndex;
    const player = players.find((p) => p.id === playerId);
    if (!player) return null;

    const isLast = currentPlayerIndex >= players.length - 1;

    const reveal = () => {
        haptics.heavy();
        setRevealed(true);
    };

    const next = () => {
        haptics.medium();
        if (isLast) {
            router.replace("/game/starting");
        } else {
            nextPlayer();
            setRevealed(false);
        }
    };

    return (
        // Fondo quieto: acá el movimiento distrae justo en el momento en que más
        // hay que mirar la pantalla.
        <Screen still>
            <View style={styles.progress}>
                <Progress
                    value={(currentPlayerIndex + 1) / players.length}
                    label={`Jugador ${currentPlayerIndex + 1} de ${players.length}`}
                    now={currentPlayerIndex + 1}
                    total={players.length}
                />
            </View>

            {/*
             * El nombre se muestra igual con la carta tapada y con la carta
             * dada vuelta; lo único que cambia es el rótulo de arriba. Así el
             * bloque no cambia de alto al revelar y la carta no se mueve.
             */}
            <Animated.View entering={FadeIn.duration(motion.quick)} style={styles.who}>
                <Text variant="label" tone={revealed ? "accent" : "muted"}>
                    {revealed ? `Jugador ${currentPlayerIndex + 1} de ${players.length}` : "Pasale el celular a"}
                </Text>
                <Text variant="title" numberOfLines={1} adjustsFontSizeToFit style={styles.whoName}>
                    {player.name.toUpperCase()}
                </Text>
            </Animated.View>

            <View style={styles.stage}>
                <RevealCard
                    // La carta se rearma entera al cambiar de jugador: sin esto,
                    // el giro de vuelta se vería con la cara del siguiente.
                    key={player.id}
                    revealed={revealed}
                    onReveal={reveal}
                    isImpostor={player.role === "Impostor"}
                    secretWord={player.secretWord}
                />
            </View>

            <View style={styles.footer}>
                {revealed ? (
                    <Animated.View entering={FadeInDown.duration(motion.base)}>
                        <Button
                            label={isLast ? "Empezar la ronda" : "Listo, pasar el celu"}
                            onPress={next}
                            // Siempre la misma variante: el color del botón era el
                            // del rol, así que lo delataba desde el otro lado de
                            // la mesa.
                            variant="primary"
                            icon={<ArrowRight size={19} color={colors.textOnAccent} />}
                        />
                    </Animated.View>
                ) : (
                    <Animated.View entering={FadeIn.duration(motion.base)}>
                        <Text variant="small" tone="faint" center>
                            Que nadie más mire la pantalla.
                        </Text>
                    </Animated.View>
                )}
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    progress: { paddingTop: space.lg, paddingBottom: space.lg },
    who: { alignItems: "center", gap: space.xs },
    whoName: { marginTop: 2 },
    // Sin `alignItems`, para que la carta se estire a lo ancho: adentro son dos
    // caras superpuestas y necesita que el hueco le fije el tamaño.
    stage: { flex: 1, justifyContent: "center", paddingVertical: space.lg },
    footer: { minHeight: 76, justifyContent: "flex-end", paddingBottom: space.xl },
});
