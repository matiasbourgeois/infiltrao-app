import { useCallback, useEffect, useRef } from "react";
import { View, Text } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { Button } from "../../components/Button";

/** Cuánto esperamos si nadie toca. Antes eran 2s y no alcanzaba ni a leerse. */
const AUTO_ADVANCE_MS = 6000;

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
        <LinearGradient colors={["#1A1A2E", "#16213E", "#1A1A2E"]} style={{ flex: 1 }}>
            {/* El StatusBar global es oscuro; sobre este fondo quedaría invisible. */}
            <StatusBar style="light" />
            <SafeAreaView className="flex-1 justify-center items-center px-8">
                <Animated.View entering={FadeIn.duration(400)} className="items-center w-full">
                    {roundNumber > 1 && (
                        <Text className="text-white/40 font-black text-[11px] uppercase tracking-[4px] mb-3">
                            Ronda {roundNumber}
                        </Text>
                    )}
                    <Text className="text-white/60 text-base font-bold mb-5 tracking-[3px] text-center uppercase">
                        El debate comienza con
                    </Text>

                    <Animated.View entering={ZoomIn.delay(200).springify()} className="w-full">
                        <View className="bg-white/10 px-8 py-8 rounded-3xl border border-white/20 mb-8">
                            <Text
                                className="text-5xl font-black text-cyan-300 text-center tracking-tighter"
                                numberOfLines={2}
                                adjustsFontSizeToFit
                            >
                                {starter?.name ?? "Jugador 1"}
                            </Text>
                        </View>
                    </Animated.View>

                    <Text className="text-white/40 text-center mb-10 px-6 leading-6">
                        Decí una palabra relacionada con la palabra clave. Después sigue el de tu
                        izquierda.
                    </Text>

                    <View className="w-full">
                        <Button label="EMPEZAR" size="xl" onPress={advance} className="h-20" />
                    </View>
                </Animated.View>
            </SafeAreaView>
        </LinearGradient>
    );
}
