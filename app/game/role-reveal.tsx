import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from "react-native-reanimated";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Fingerprint from "lucide-react-native/icons/fingerprint-pattern";
import EyeOff from "lucide-react-native/icons/eye-off";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Progress } from "../../ui/Progress";
import { colors, elevation, gradients, motion, radius, space } from "../../theme/tokens";

type Step = "handoff" | "hidden" | "shown";

export default function RoleReveal() {
    const ready = useGameGuard("reveal");
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const revealOrder = useGameStore((s) => s.revealOrder);
    const currentPlayerIndex = useGameStore((s) => s.currentPlayerIndex);
    const nextPlayer = useGameStore((s) => s.nextPlayer);
    const haptics = useHaptics();

    // Arranca en "handoff" para que el primero también tenga que confirmar que
    // es él: si no, el que configuró la partida ya está mirando la carta.
    const [step, setStep] = useState<Step>("handoff");

    /**
     * Si la app pierde el foco con la carta destapada, se vuelve a tapar.
     *
     * Pasa todo el tiempo: se bloquea la pantalla sola, o alguien toca el botón
     * de inicio sin querer. Al volver, el rol quedaba a la vista de quien
     * agarrara el teléfono. Retrocede un solo paso, a la carta tapada, así el
     * dueño la vuelve a destapar con un toque.
     *
     * Sólo aplica en este momento del juego: en el resto de las pantallas no hay
     * nada oculto que proteger.
     */
    const stepRef = useRef(step);
    stepRef.current = step;

    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => {
            if (state !== "active" && stepRef.current === "shown") setStep("hidden");
        });
        return () => subscription.remove();
    }, []);

    if (!ready) return null;

    // El índice recorre el orden sorteado, no la lista de nombres.
    const playerId = revealOrder[currentPlayerIndex] ?? currentPlayerIndex;
    const player = players.find((p) => p.id === playerId);
    if (!player) return null;

    const isLast = currentPlayerIndex >= players.length - 1;

    const next = () => {
        haptics.medium();
        if (isLast) {
            router.replace("/game/starting");
        } else {
            nextPlayer();
            setStep("handoff");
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

            {step === "handoff" ? (
                <Handoff
                    key={`handoff-${player.id}`}
                    name={player.name}
                    index={currentPlayerIndex}
                    total={players.length}
                    onReady={() => {
                        haptics.light();
                        setStep("hidden");
                    }}
                />
            ) : (
                <>
                    <Animated.View entering={FadeIn.duration(motion.quick)} style={styles.who}>
                        <Text variant="label" tone="accent">
                            Jugador {currentPlayerIndex + 1} de {players.length}
                        </Text>
                        <Text variant="title" numberOfLines={1} adjustsFontSizeToFit style={styles.whoName}>
                            {player.name.toUpperCase()}
                        </Text>
                    </Animated.View>

                    <View style={styles.stage}>
                        {step === "hidden" ? (
                            <Cover
                                key={`cover-${player.id}`}
                                onReveal={() => {
                                    haptics.heavy();
                                    setStep("shown");
                                }}
                            />
                        ) : (
                            <RoleCard
                                key={`role-${player.id}`}
                                isImpostor={player.role === "Impostor"}
                                secretWord={player.secretWord}
                            />
                        )}
                    </View>

                    <View style={styles.footer}>
                        {step === "shown" && (
                            <Animated.View entering={FadeInDown.duration(motion.base)}>
                                <Button
                                    label={isLast ? "Empezar la ronda" : "Listo, pasar el celu"}
                                    onPress={next}
                                    // Siempre la misma variante: el color del botón
                                    // era el del rol, así que lo delataba desde el
                                    // otro lado de la mesa.
                                    variant="primary"
                                    icon={<ArrowRight size={19} color={colors.textOnAccent} />}
                                />
                            </Animated.View>
                        )}
                    </View>
                </>
            )}
        </Screen>
    );
}

/**
 * Pantalla neutra entre jugador y jugador.
 *
 * Antes, al tocar "siguiente" aparecía de una la carta del que venía, mientras
 * el anterior todavía tenía el celular en la mano: podía seguir tocando y ver
 * los diez roles.
 */
function Handoff({
    name,
    index,
    total,
    onReady,
}: {
    name: string;
    index: number;
    total: number;
    onReady: () => void;
}) {
    return (
        <Animated.View
            entering={FadeIn.duration(motion.base)}
            exiting={FadeOut.duration(motion.instant)}
            style={styles.handoff}
        >
            <Animated.View entering={ZoomIn.springify().damping(16)} style={styles.handoffIcon}>
                <EyeOff size={30} color={colors.accentBright} />
            </Animated.View>

            <Text variant="label" tone="muted" center>
                Pasale el celular a
            </Text>
            <Text variant="display" center numberOfLines={2} adjustsFontSizeToFit style={styles.handoffName}>
                {name.toUpperCase()}
            </Text>
            <Text variant="small" tone="faint" center>
                Jugador {index + 1} de {total}
            </Text>

            <View style={styles.handoffAction}>
                <Button label={`Soy ${name}`} onPress={onReady} />
            </View>

            <Text variant="small" tone="faint" center style={styles.handoffWarn}>
                Que nadie más mire la pantalla hasta que pases el celu.
            </Text>
        </Animated.View>
    );
}

/** La carta tapada. Se toca para revelar. */
function Cover({ onReveal }: { onReveal: () => void }) {
    return (
        <Animated.View entering={FadeIn.duration(motion.quick)} style={styles.cardWrap}>
            <Pressable
                onPress={onReveal}
                accessibilityRole="button"
                accessibilityLabel="Revelar mi rol"
                style={({ pressed }) => [styles.cover, pressed && styles.coverPressed]}
            >
                <LinearGradient
                    colors={gradients.dim}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />
                <View style={styles.coverIcon}>
                    <Fingerprint size={64} color={colors.accentBright} />
                </View>
                <Text variant="title" center style={styles.coverTitle}>
                    TOCÁ PARA{"\n"}REVELAR
                </Text>
                <View style={styles.coverBadge}>
                    <Text variant="label" tone="faint">
                        Sólo vos podés ver esto
                    </Text>
                </View>
            </Pressable>
        </Animated.View>
    );
}

/**
 * La carta revelada.
 *
 * Las dos versiones son idénticas en color, forma, ícono y masa visual: mismo
 * gradiente, mismo panel del mismo tamaño, mismo bloque de texto de alto fijo.
 *
 * No alcanza con igualar el color. Antes el civil tenía un panel claro grande
 * con la palabra y el infiltrado un bloque oscuro con instrucciones: desde el
 * otro lado de la mesa no se lee el texto, se lee la forma.
 */
function RoleCard({ isImpostor, secretWord }: { isImpostor: boolean; secretWord: string | null }) {
    return (
        <Animated.View entering={ZoomIn.springify().damping(17).mass(0.9)} style={styles.cardWrap}>
            <View style={[styles.role, elevation.glow]}>
                <LinearGradient
                    colors={gradients.accentVivid}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                    colors={["rgba(255,255,255,0.18)", "rgba(255,255,255,0)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.8, y: 1 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                />

                <View style={styles.roleBody}>
                    <View style={styles.roleIcon}>
                        <Fingerprint size={40} color={colors.textOnAccent} />
                    </View>

                    <Text variant="label" tone="onAccent" center style={styles.roleLabel}>
                        Tu palabra clave
                    </Text>

                    <View style={styles.wordWell}>
                        <Text
                            variant="title"
                            tone="accent"
                            center
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={styles.word}
                        >
                            {isImpostor ? "NO TENÉS" : secretWord?.toUpperCase()}
                        </Text>
                    </View>

                    {/*
                     * El texto es el mismo para los dos roles, a propósito.
                     *
                     * Con textos distintos, aunque la caja tenga alto fijo, cada
                     * uno caía en distinta cantidad de líneas según el ancho de
                     * pantalla y el tamaño de fuente del sistema: la masa de
                     * texto terminaba delatando el rol desde el otro lado de la
                     * mesa. La regla que explica es la misma para todos, así que
                     * no hace falta que difieran. Lo único que cambia entre una
                     * carta y otra es la palabra de arriba.
                     */}
                    <View style={styles.roleNote}>
                        {/*
                         * El texto se encoge para entrar en la caja en vez de
                         * desbordarla: con la fuente del sistema en grande, seis
                         * líneas no entran en 116px, y si una versión desborda y
                         * la otra no, la forma delata el rol.
                         */}
                        <Text
                            variant="small"
                            tone="onAccent"
                            center
                            numberOfLines={5}
                            adjustsFontSizeToFit
                            maxFontSizeMultiplier={1.2}
                        >
                            En tu turno decí una palabra relacionada con la clave, pero no tan obvia. Al
                            Infiltrao que caiga le queda una última chance de arriesgarla.
                        </Text>
                    </View>
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    progress: { paddingTop: space.lg, paddingBottom: space.xl },
    who: { alignItems: "center", gap: space.xs },
    whoName: { marginTop: 2 },
    stage: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: space.lg },
    footer: { minHeight: 76, justifyContent: "flex-end", paddingBottom: space.xl },

    handoff: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: space.xxl },
    handoffIcon: {
        width: 76,
        height: 76,
        borderRadius: radius.pill,
        backgroundColor: colors.accentSoft,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: space.xl,
    },
    handoffName: { marginTop: space.sm, marginBottom: space.xs },
    handoffAction: { alignSelf: "stretch", marginTop: space.xxl },
    handoffWarn: { marginTop: space.lg, paddingHorizontal: space.xl },

    cardWrap: { width: "100%" },
    cover: {
        borderRadius: radius.xxl,
        overflow: "hidden",
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairlineStrong,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: space.xxxl,
        paddingHorizontal: space.xl,
        minHeight: 340,
    },
    coverPressed: { opacity: 0.85 },
    coverIcon: {
        width: 116,
        height: 116,
        borderRadius: radius.pill,
        backgroundColor: colors.accentSoft,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: space.xl,
    },
    coverTitle: { lineHeight: 34 },
    coverBadge: {
        marginTop: space.xl,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceStrong,
    },

    role: {
        borderRadius: radius.xxl,
        overflow: "hidden",
        minHeight: 330,
        // El fondo define el contorno del que Android saca la sombra: sin
        // esto el resplandor sale cuadrado detrás de un borde redondeado.
        backgroundColor: colors.accentDeep,
    },
    roleBody: { padding: space.xl, alignItems: "center", justifyContent: "center", flex: 1 },
    roleIcon: {
        width: 72,
        height: 72,
        borderRadius: radius.pill,
        backgroundColor: "rgba(0,0,0,0.16)",
        alignItems: "center",
        justifyContent: "center",
    },
    roleLabel: { marginTop: space.lg, marginBottom: space.md },
    wordWell: {
        alignSelf: "stretch",
        backgroundColor: colors.well,
        borderRadius: radius.lg,
        paddingVertical: space.xl,
        paddingHorizontal: space.lg,
        alignItems: "center",
        justifyContent: "center",
        minHeight: 88,
    },
    // El interlineado va explícito: heredaba el de `title` (34), que para
    // 32px queda por debajo de la caja de línea y corta las tildes.
    word: { fontSize: 32, lineHeight: 36 },
    roleNote: {
        alignSelf: "stretch",
        marginTop: space.lg,
        height: 116,
        justifyContent: "center",
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        backgroundColor: "rgba(0,0,0,0.16)",
    },
});
