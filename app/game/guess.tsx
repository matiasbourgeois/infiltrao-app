import { useRef, useState } from "react";
import { Alert, View, Text, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Button } from "../../components/Button";
import { GRADIENTS } from "../../constants/theme";

/**
 * La última chance del infiltrao descubierto.
 *
 * La carta de rol le venía prometiendo "descubrí la palabra antes que te voten"
 * y no existía ninguna forma de arriesgarla: deducirla no servía absolutamente
 * de nada. Ésta es la jugada característica del género y ahora está.
 */
export default function GuessScreen() {
    const ready = useGameGuard("guess");
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const lastEliminatedId = useGameStore((s) => s.lastEliminatedId);
    const submitGuess = useGameStore((s) => s.submitGuess);
    const haptics = useHaptics();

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
        Alert.alert("¿Paso sin arriesgar?", "Si no arriesgás, se resuelve la partida sin tu intento.", [
            { text: "Sigo pensando", style: "cancel" },
            {
                text: "Paso",
                style: "destructive",
                onPress: () => {
                    submitted.current = true;
                    submit();
                },
            },
        ]);
    };

    return (
        <View className="flex-1">
            <LinearGradient colors={GRADIENTS.secondary} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    className="flex-1"
                >
                    <View className="flex-1 px-8 justify-center">
                        <MotiView from={{ opacity: 0, translateY: 20 }} animate={{ opacity: 1, translateY: 0 }}>
                            <View className="items-center mb-8">
                                <View className="bg-white/20 p-6 rounded-full mb-5">
                                    <ShieldAlert size={54} color="white" />
                                </View>
                                <Text className="text-white/70 font-black text-[11px] uppercase tracking-[4px] mb-2">
                                    Cayó el Infiltrao
                                </Text>
                                <Text
                                    className="text-white text-5xl font-black tracking-tighter text-center"
                                    numberOfLines={2}
                                    adjustsFontSizeToFit
                                >
                                    {caught?.name.toUpperCase()}
                                </Text>
                            </View>

                            <View className="bg-black/20 rounded-[32px] p-7 border border-white/20">
                                <Text className="text-white font-black text-center text-lg leading-7 mb-2">
                                    Última chance
                                </Text>
                                <Text className="text-white/90 font-medium text-center text-sm leading-6 mb-6">
                                    Si adivinás la palabra clave, les robás la partida. Pasale el celular
                                    sólo a {caught?.name ?? "quien cayó"}.
                                </Text>

                                <TextInput
                                    className="bg-white text-2xl font-black text-gray-900 text-center py-5 px-4 rounded-[24px]"
                                    placeholder="Escribí la palabra"
                                    placeholderTextColor="#CBD5E1"
                                    value={guess}
                                    onChangeText={setGuess}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    returnKeyType="done"
                                    onSubmitEditing={handleSubmit}
                                    accessibilityLabel="Tu intento de adivinar la palabra clave"
                                />
                            </View>

                            <View className="mt-8">
                                <Button
                                    label={guess.trim() ? "ARRIESGAR" : "NO SÉ, PASO"}
                                    size="xl"
                                    variant="primary"
                                    onPress={handleSubmit}
                                    className="h-20"
                                />
                            </View>
                        </MotiView>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}
