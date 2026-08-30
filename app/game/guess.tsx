import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Screen } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Field } from "../../ui/Field";
import { useDialog } from "../../ui/Dialog";
import { colors, elevation, gradients, motion, radius, space } from "../../theme/tokens";

/**
 * La última chance del infiltrao descubierto.
 *
 * La carta de rol le venía prometiendo "descubrí la palabra antes que te voten"
 * y no existía ninguna forma de arriesgarla: deducirla no servía de nada. Ésta
 * es la jugada característica del género.
 */
export default function GuessScreen() {
    const ready = useGameGuard("guess");
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const lastEliminatedId = useGameStore((s) => s.lastEliminatedId);
    const submitGuess = useGameStore((s) => s.submitGuess);
    const haptics = useHaptics();
    const dialog = useDialog();

    const [guess, setGuess] = useState("");
    // La navegación es diferida, así que el botón sigue vivo un commit más.
    const submitted = useRef(false);

    if (!ready) return null;

    const caught = players.find((p) => p.id === lastEliminatedId);

    const submit = () => {
        const correct = submitGuess(guess);
        if (correct) haptics.success();
        else haptics.error();

        // El store ya decidió si la partida terminó o si sigue.
        const phase = useGameStore.getState().gamePhase;
        router.replace(phase === "result" ? "/game/result" : "/game/elimination");
    };

    /**
     * Pasar sin arriesgar cierra la partida, así que se confirma.
     *
     * Es el momento más dramático del juego y estaba a un pulgar de terminarse:
     * el botón mandaba una respuesta vacía derecho a resolver.
     */
    const handleSubmit = () => {
        if (submitted.current) return;
        if (guess.trim()) {
            submitted.current = true;
            submit();
            return;
        }
        dialog.show({
            title: "¿Pasás sin arriesgar?",
            message: "Si no arriesgás, se resuelve la partida sin tu intento.",
            tone: "warn",
            actions: [
                { label: "Sigo pensando", tone: "glass" },
                {
                    label: "Paso",
                    tone: "warn",
                    primary: true,
                    onPress: () => {
                        submitted.current = true;
                        submit();
                    },
                },
            ],
        });
    };

    return (
        <Screen tint="warn" still>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={styles.flex}
            >
                <View style={styles.body}>
                    <Animated.View entering={ZoomIn.springify().damping(16)} style={[styles.icon, elevation.glowWarn]}>
                        <LinearGradient
                            colors={gradients.warn}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                        />
                        <ShieldAlert size={34} color={colors.textOnAccent} />
                    </Animated.View>

                    <Animated.View entering={FadeIn.delay(80).duration(motion.base)} style={styles.headline}>
                        <Text variant="label" tone="warn" center>
                            Cayó el Infiltrao
                        </Text>
                        <Text variant="display" center numberOfLines={2} adjustsFontSizeToFit style={styles.name}>
                            {caught?.name.toUpperCase()}
                        </Text>
                    </Animated.View>

                    <Animated.View entering={FadeIn.delay(160).duration(motion.base)} style={styles.panel}>
                        <Text variant="heading" center>
                            Última chance
                        </Text>
                        <Text variant="small" tone="muted" center style={styles.explain}>
                            Si adivinás la palabra clave, les robás la partida. Pasale el celular sólo a{" "}
                            {caught?.name ?? "quien cayó"}.
                        </Text>

                        <Field
                            value={guess}
                            onChangeText={setGuess}
                            placeholder="Escribí la palabra"
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="done"
                            onSubmitEditing={handleSubmit}
                            accessibilityLabel="Tu intento de adivinar la palabra clave"
                            containerStyle={styles.input}
                            style={styles.inputText}
                        />
                    </Animated.View>
                </View>

                <View style={styles.footer}>
                    <Button
                        label={guess.trim() ? "Arriesgar" : "No sé, paso"}
                        variant={guess.trim() ? "warn" : "glass"}
                        onPress={handleSubmit}
                    />
                </View>
            </KeyboardAvoidingView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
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
    panel: {
        alignSelf: "stretch",
        marginTop: space.xxl,
        padding: space.xl,
        borderRadius: radius.xl,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
    },
    explain: { marginTop: space.sm, marginBottom: space.xl },
    input: { minHeight: 62 },
    inputText: { fontSize: 20, lineHeight: 26, textAlign: "center" },
    footer: { paddingBottom: space.xl },
});
