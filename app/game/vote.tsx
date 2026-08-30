import { useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import Check from "lucide-react-native/icons/check";
import User from "lucide-react-native/icons/user";
import { useGameStore } from "../../store/useGameStore";
import { useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen, Header } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Surface } from "../../ui/Surface";
import { colors, elevation, gradients, motion, radius, space } from "../../theme/tokens";
import { alive } from "../../game/engine";
import { Player } from "../../types/game";

export default function GameVote() {
    const ready = useGameGuard("playing");

    const players = useGameStore((s) => s.players);
    const roundNumber = useGameStore((s) => s.roundNumber);
    const castVote = useGameStore((s) => s.castVote);
    const haptics = useHaptics();

    const [selectedId, setSelectedId] = useState<number | null>(null);

    // La navegación es diferida, así que el botón sigue vivo un commit más y un
    // segundo voto volvería a sumar el punto de la partida.
    const voted = useRef(false);

    // Acá el botón de atrás vuelve a la ronda en vez de ofrecer abandonar: es
    // un paso del juego, no una salida.
    useEffect(() => {
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            router.replace("/game/round");
            return true;
        });
        return () => subscription.remove();
    }, []);

    if (!ready) return null;

    const inPlay = alive(players);

    const confirm = () => {
        if (selectedId === null || voted.current) return;
        voted.current = true;
        haptics.heavy();
        const outcome = castVote(selectedId);
        // La pantalla siguiente la decide el resultado del voto, no la pantalla.
        if (outcome.kind === "guess") router.replace("/game/guess");
        else if (outcome.kind === "win") router.replace("/game/result");
        else router.replace("/game/elimination");
    };

    return (
        <Screen>
            {/*
             * Se puede volver a la ronda.
             *
             * Antes esto era un callejón sin salida: el que tocaba "ir a votar"
             * por error se llevaba puesta la partida, porque desde acá sólo se
             * salía votando. El cronómetro sigue corriendo mientras tanto, así
             * que volver no cuesta nada.
             */}
            <Header
                title="Votación"
                eyebrow={roundNumber > 1 ? `Ronda ${roundNumber}` : "¿Quién es el Infiltrao?"}
                onBack={() => {
                    haptics.light();
                    router.replace("/game/round");
                }}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <Animated.View entering={FadeInDown.duration(motion.base)}>
                    <Surface>
                        <Text variant="body" tone="muted">
                            Debatan y elijan a un sospechoso.{" "}
                            <Text variant="bodyStrong">Se elimina uno por ronda.</Text> El Pueblo gana cuando no quede
                            ningún Infiltrao; los Infiltraos ganan cuando igualen en número al Pueblo.
                        </Text>
                    </Surface>
                </Animated.View>

                <View style={styles.grid}>
                    {inPlay.map((player, i) => (
                        <VoteCard
                            key={player.id}
                            player={player}
                            selected={selectedId === player.id}
                            index={i}
                            onPress={() => {
                                haptics.light();
                                setSelectedId(player.id);
                            }}
                        />
                    ))}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <Button
                    label="Confirmar voto"
                    variant="warn"
                    onPress={confirm}
                    disabled={selectedId === null}
                    icon={<Check size={19} color={colors.textOnAccent} />}
                />
            </View>
        </Screen>
    );
}

function VoteCard({
    player,
    selected,
    index,
    onPress,
}: {
    player: Player;
    selected: boolean;
    index: number;
    onPress: () => void;
}) {
    const press = useSharedValue(0);
    const animated = useAnimatedStyle(() => ({
        transform: [{ scale: withSpring((selected ? 1.02 : 1) - press.value * 0.04, motion.spring) }],
    }));

    return (
        <Animated.View
            entering={FadeInDown.delay(60 + index * 40).duration(motion.base)}
            style={[styles.cell, animated]}
        >
            <Pressable
                onPress={onPress}
                onPressIn={() => (press.value = 1)}
                onPressOut={() => (press.value = 0)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Votar a ${player.name}`}
                style={[styles.card, selected && styles.cardSelected, selected && elevation.glowWarn]}
            >
                {selected && (
                    <LinearGradient
                        colors={gradients.warn}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                    />
                )}

                <View style={[styles.avatar, selected && styles.avatarSelected]}>
                    <User size={26} color={selected ? colors.textOnAccent : colors.textFaint} />
                </View>

                <Text
                    variant="bodyStrong"
                    tone={selected ? "onAccent" : "default"}
                    center
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    style={styles.name}
                >
                    {player.name}
                </Text>

                {selected && (
                    <View style={styles.check}>
                        <Check size={14} color={colors.textOnAccent} />
                    </View>
                )}
            </Pressable>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingBottom: space.lg },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: space.md, marginTop: space.xl },
    cell: { width: "47.8%" },
    card: {
        aspectRatio: 0.86,
        borderRadius: radius.xl,
        overflow: "hidden",
        // El fondo define el contorno del que Android saca la sombra: sin
        // esto el resplandor sale cuadrado detrás de un borde redondeado.
        // Cuando está elegida el gradiente ámbar la tapa; cuando no,
        // este vidrio es lo que se ve.
        alignItems: "center",
        justifyContent: "center",
        padding: space.lg,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
    },
    cardSelected: { borderColor: "transparent" },
    avatar: {
        width: 60,
        height: 60,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceStrong,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: space.md,
    },
    avatarSelected: { backgroundColor: "rgba(0,0,0,0.18)" },
    name: { paddingHorizontal: space.xs },
    check: {
        position: "absolute",
        top: space.md,
        right: space.md,
        width: 24,
        height: 24,
        borderRadius: radius.pill,
        backgroundColor: colors.text,
        alignItems: "center",
        justifyContent: "center",
    },
    footer: { paddingTop: space.md, paddingBottom: space.xl },
});
