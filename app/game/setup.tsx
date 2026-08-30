import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, Image } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import Clock from "lucide-react-native/icons/clock";
import UserX from "lucide-react-native/icons/user-x";
import Users from "lucide-react-native/icons/users";
import PenLine from "lucide-react-native/icons/pen-line";
import { useGameStore } from "../../store/useGameStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { Screen, Header } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Choice } from "../../ui/Choice";
import { Surface } from "../../ui/Surface";
import { Field } from "../../ui/Field";
import { useDialog } from "../../ui/Dialog";
import { colors, gradients, motion, radius, space } from "../../theme/tokens";
import { useHaptics } from "../../hooks/useHaptics";
import { useKeyboardAwareScroll } from "../../hooks/useKeyboardAwareScroll";
import { DURATION_OPTIONS, duplicateNames, maxImpostorsFor, MAX_PLAYERS, MIN_PLAYERS } from "../../game/engine";

const PLAYER_OPTIONS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

/** Coma decimal, no punto: acá "1.5 min" se lee mal. */
const formatDuration = (secs: number) => {
    const mins = secs / 60;
    return Number.isInteger(mins) ? `${mins} min` : `${String(mins).replace(".", ",")} min`;
};

export default function GameSetup() {
    const playerCount = useGameStore((s) => s.playerCount);
    const impostorCount = useGameStore((s) => s.impostorCount);
    const playerNames = useGameStore((s) => s.playerNames);
    const timerDuration = useGameStore((s) => s.timerDuration);
    const currentDeck = useGameStore((s) => s.currentDeck);
    const setPlayerCount = useGameStore((s) => s.setPlayerCount);
    const setImpostorCount = useGameStore((s) => s.setImpostorCount);
    const setPlayerNames = useGameStore((s) => s.setPlayerNames);
    const setTimerDuration = useGameStore((s) => s.setTimerDuration);
    const startGame = useGameStore((s) => s.startGame);

    const familyMode = useSettingsStore((s) => s.familyMode);
    const haptics = useHaptics();
    const dialog = useDialog();
    const insets = useSafeAreaInsets();
    const { scrollRef, registerField, onFieldFocus, onScroll, keyboardPadding } = useKeyboardAwareScroll();

    // Se siembra desde el store: `resetGame` conserva los nombres a propósito,
    // pero antes esta pantalla los ignoraba y arrancaba siempre en blanco, así
    // que con ocho personas había que retipear los ocho en cada partida.
    const [localNames, setLocalNames] = useState<string[]>(() =>
        Array.from({ length: playerCount }, (_, i) => playerNames[i] ?? "")
    );

    useEffect(() => {
        setLocalNames((prev) => {
            if (prev.length === playerCount) return prev;
            return playerCount > prev.length
                ? [...prev, ...Array(playerCount - prev.length).fill("")]
                : prev.slice(0, playerCount);
        });
    }, [playerCount]);

    const maxImpostors = maxImpostorsFor(playerCount);
    const dupes = duplicateNames(localNames);
    const canStart = currentDeck !== null && dupes.length === 0;

    const start = () => {
        if (!canStart) {
            haptics.error();
            return;
        }
        setPlayerNames(localNames);

        if (!startGame()) {
            // Único caso posible hoy: el Modo Familiar dejó el mazo sin
            // palabras. Antes esto era un haptics.error() y nada más — el botón
            // simplemente no hacía nada y no había forma de saber por qué.
            haptics.error();
            dialog.show({
                title: "No hay palabras para jugar",
                tone: "warn",
                message: familyMode
                    ? `"${currentDeck?.name}" no tiene palabras aptas para el Modo Familiar. Probá con otro mazo o apagá el modo en Ajustes.`
                    : `"${currentDeck?.name}" se quedó sin palabras. Probá con otro mazo.`,
                actions: [{ label: "Entendido", primary: true }],
            });
            return;
        }

        haptics.success();
        router.replace("/game/role-reveal");
    };

    const deckIsImage = currentDeck?.icon.startsWith("file://") || currentDeck?.icon.startsWith("http");

    return (
        <Screen>
            {/*
             * El KeyboardAvoidingView va por fuera del área segura: adentro, su
             * marco ya viene desplazado por el inset superior y con "padding"
             * desplaza de más. En Android, "height" es poco confiable bajo
             * edge-to-edge, así que ahí va sin behavior.
             */}
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={insets.top}
                style={styles.flex}
            >
                <Header
                    title="Partida"
                    eyebrow="Configuración"
                    onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                />

                <ScrollView
                    ref={scrollRef}
                    showsVerticalScrollIndicator={false}
                    // El relleno de abajo crece con el teclado: sin eso, el
                    // último campo no tiene a dónde desplazarse.
                    contentContainerStyle={[styles.scroll, { paddingBottom: space.xxl + keyboardPadding }]}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="none"
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                >
                    <Animated.View entering={FadeInDown.duration(motion.base)}>
                        <View style={styles.deck}>
                            <LinearGradient
                                colors={gradients.accentVivid}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={StyleSheet.absoluteFill}
                            />
                            <View style={styles.deckRow}>
                                <View style={styles.deckIcon}>
                                    {deckIsImage ? (
                                        <Image source={{ uri: currentDeck!.icon }} style={styles.deckImage} resizeMode="cover" />
                                    ) : (
                                        <Text style={styles.deckEmoji}>{currentDeck?.icon}</Text>
                                    )}
                                </View>
                                <View style={styles.deckText}>
                                    <Text variant="label" tone="onAccent">
                                        Mazo elegido
                                    </Text>
                                    <Text variant="heading" tone="onAccent" numberOfLines={2} adjustsFontSizeToFit>
                                        {currentDeck?.name}
                                    </Text>
                                </View>
                            </View>
                            {currentDeck?.audience ? (
                                <View style={styles.audience}>
                                    <TriangleAlert size={15} color={colors.textOnAccent} />
                                    <Text variant="small" tone="onAccent" style={styles.audienceText}>
                                        {currentDeck.audience}
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    </Animated.View>

                    <Section icon={<Users size={19} color={colors.accentBright} />} title="¿Cuántos juegan?" delay={60}>
                        <View style={styles.grid}>
                            {PLAYER_OPTIONS.map((n) => (
                                <Choice
                                    key={n}
                                    label={String(n)}
                                    selected={playerCount === n}
                                    onPress={() => setPlayerCount(n)}
                                    accessibilityLabel={`${n} jugadores`}
                                    style={styles.gridCell}
                                />
                            ))}
                        </View>
                    </Section>

                    <Section icon={<UserX size={19} color={colors.accentBright} />} title="¿Cuántos Infiltraos?" delay={120}>
                        <View style={styles.pair}>
                            {[1, 2].map((n) => (
                                <Choice
                                    key={n}
                                    label={n === 1 ? "1 Infiltrao" : "2 Infiltraos"}
                                    selected={impostorCount === n}
                                    disabled={n > maxImpostors}
                                    onPress={() => setImpostorCount(n)}
                                    style={styles.pairCell}
                                />
                            ))}
                        </View>
                        {maxImpostors < 2 && (
                            <Text variant="small" tone="faint" style={styles.note}>
                                Con {playerCount} jugadores, dos Infiltraos ganan demasiado rápido: con sacar a uno o
                                dos del Pueblo ya empatan. Se habilita desde 7.
                            </Text>
                        )}
                    </Section>

                    <Section icon={<Clock size={19} color={colors.accentBright} />} title="Duración de la ronda" delay={180}>
                        <View style={styles.grid}>
                            {DURATION_OPTIONS.map((secs) => (
                                <Choice
                                    key={secs}
                                    label={formatDuration(secs)}
                                    selected={timerDuration === secs}
                                    onPress={() => setTimerDuration(secs)}
                                    style={styles.durationCell}
                                />
                            ))}
                        </View>
                        <Text variant="small" tone="faint" style={styles.note}>
                            Sugerido para {playerCount} jugadores: unos 20 segundos por cabeza.
                        </Text>
                    </Section>

                    <Section icon={<PenLine size={19} color={colors.accentBright} />} title="Nombres" delay={240}>
                        <Surface padded={false} style={styles.names}>
                            {localNames.map((name, i) => {
                                const isDupe = name.trim() !== "" && dupes.includes(name.trim().toLowerCase());
                                return (
                                    <Field
                                        key={i}
                                        badge={String(i + 1)}
                                        containerRef={registerField(`name-${i}`)}
                                        onFocus={onFieldFocus(`name-${i}`)}
                                        value={name}
                                        onChangeText={(text) =>
                                            setLocalNames((prev) => prev.map((n, j) => (j === i ? text : n)))
                                        }
                                        placeholder={`Jugador ${i + 1}`}
                                        maxLength={14}
                                        invalid={isDupe}
                                        accessibilityLabel={`Nombre del jugador ${i + 1}`}
                                        containerStyle={styles.nameField}
                                    />
                                );
                            })}
                        </Surface>
                        {dupes.length > 0 && (
                            <View style={styles.warnRow}>
                                <TriangleAlert size={14} color={colors.danger} />
                                <Text variant="small" tone="danger" style={styles.warnText}>
                                    Hay nombres repetidos: en la votación van a aparecer dos tarjetas iguales y no van
                                    a saber a quién están votando.
                                </Text>
                            </View>
                        )}
                    </Section>
                </ScrollView>

                <View style={styles.footer}>
                    <Button label="Repartir roles" onPress={start} disabled={!canStart} />
                </View>
            </KeyboardAvoidingView>
        </Screen>
    );
}

function Section({
    icon,
    title,
    delay,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    delay: number;
    children: React.ReactNode;
}) {
    return (
        <Animated.View entering={FadeInDown.delay(delay).duration(motion.base)} style={styles.section}>
            <View style={styles.sectionHead}>
                <View style={styles.sectionIcon}>{icon}</View>
                <Text variant="heading" style={styles.sectionTitle} numberOfLines={2}>
                    {title}
                </Text>
            </View>
            {children}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    scroll: { paddingBottom: space.xxl },

    deck: { borderRadius: radius.xl, overflow: "hidden", padding: space.xl },
    deckRow: { flexDirection: "row", alignItems: "center", gap: space.lg },
    deckIcon: {
        width: 58,
        height: 58,
        borderRadius: radius.md,
        backgroundColor: "rgba(0,0,0,0.18)",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    deckImage: { width: 58, height: 58 },
    deckEmoji: { fontSize: 30, lineHeight: 38 },
    deckText: { flex: 1, gap: 2 },
    audience: {
        flexDirection: "row",
        gap: space.sm,
        marginTop: space.lg,
        padding: space.md,
        borderRadius: radius.sm,
        backgroundColor: "rgba(0,0,0,0.2)",
    },
    audienceText: { flex: 1 },

    section: { marginTop: space.xxl },
    sectionHead: { flexDirection: "row", alignItems: "center", gap: space.md, marginBottom: space.lg },
    sectionIcon: {
        width: 38,
        height: 38,
        borderRadius: radius.sm,
        backgroundColor: colors.accentSoft,
        alignItems: "center",
        justifyContent: "center",
    },
    sectionTitle: { flex: 1 },

    grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
    gridCell: { width: "22.4%", aspectRatio: 1 },
    durationCell: { width: "30.5%" },
    pair: { flexDirection: "row", gap: space.md },
    pairCell: { flex: 1, minHeight: 62 },
    note: { marginTop: space.md },

    names: { padding: space.md, gap: space.sm },
    nameField: { backgroundColor: "transparent", borderColor: colors.hairline },

    warnRow: { flexDirection: "row", gap: space.sm, marginTop: space.md, alignItems: "flex-start" },
    warnText: { flex: 1 },

    footer: { paddingTop: space.md, paddingBottom: space.xl },
});
