import { useRef, useState } from "react";
import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import User from "lucide-react-native/icons/user";
import XCircle from "lucide-react-native/icons/circle-x";
import { useGameStore } from "../../store/useGameStore";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Button } from "../../components/Button";
import { COLORS } from "../../constants/theme";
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
     * re-renderizarse con el estado ya vacío: la tarjeta pasaba de verde "era
     * infiltrao" a roja "era del pueblo", con el nombre en blanco, justo a la
     * salida.
     *
     * Congelarlo también es lo correcto semánticamente: esto es el parte de algo
     * que ya pasó, no una vista en vivo.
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

    const handleNext = () => {
        if (advanced.current) return;
        advanced.current = true;
        haptics.medium();
        nextRound();
        router.replace("/game/starting");
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient
                colors={snapshot.wasImpostor ? ["#ECFDF5", "#FFFFFF"] : ["#FEF2F2", "#FFFFFF"]}
                style={{ position: "absolute", inset: 0 }}
            />

            <SafeAreaView className="flex-1">
                <View className="flex-1 px-8 justify-center">
                    <MotiView
                        from={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ type: "spring", damping: 14 }}
                        className="items-center"
                    >
                        <View
                            className={`p-7 rounded-full mb-6 ${
                                snapshot.wasImpostor ? "bg-emerald-100" : "bg-red-100"
                            }`}
                        >
                            {snapshot.wasImpostor ? (
                                <ShieldAlert size={54} color="#047857" />
                            ) : (
                                <User size={54} color="#B91C1C" />
                            )}
                        </View>

                        <Text className="text-gray-500 font-black text-[11px] uppercase tracking-[4px] mb-2">
                            Se fue de la mesa
                        </Text>
                        <Text
                            className="text-5xl font-black text-gray-900 tracking-tighter text-center mb-4"
                            numberOfLines={2}
                            adjustsFontSizeToFit
                        >
                            {snapshot.name.toUpperCase()}
                        </Text>

                        <View
                            className={`px-6 py-3 rounded-full mb-8 ${
                                snapshot.wasImpostor ? "bg-emerald-700" : "bg-red-700"
                            }`}
                        >
                            <Text
                                className="text-white font-black text-sm uppercase tracking-widest"
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                maxFontSizeMultiplier={1.3}
                            >
                                {snapshot.wasImpostor ? "Era Infiltrao" : "Era del Pueblo"}
                            </Text>
                        </View>

                        {snapshot.guessWasWrong && (
                            <View className="bg-gray-50 border border-gray-100 rounded-[28px] px-6 py-5 mb-8 w-full">
                                <View className="flex-row items-center justify-center mb-1">
                                    <XCircle size={16} color={COLORS.gray[500]} />
                                    <Text className="text-gray-600 font-black text-xs uppercase tracking-widest ml-2">
                                        Erró la palabra
                                    </Text>
                                </View>
                                <Text className="text-gray-500 font-medium text-center text-sm leading-5">
                                    Arriesgó y no acertó, así que la partida sigue.
                                </Text>
                            </View>
                        )}

                        <View className="bg-white border border-gray-100 rounded-[28px] px-8 py-6 w-full mb-10">
                            <Text className="text-gray-500 font-black text-[10px] uppercase tracking-[3px] text-center mb-3">
                                Quedan en la mesa
                            </Text>
                            <View className="flex-row justify-center items-center">
                                <View className="items-center px-6">
                                    <Text className="text-4xl font-black text-primary">{snapshot.civilians}</Text>
                                    <Text className="text-gray-500 font-bold text-[11px] uppercase tracking-wider mt-1">
                                        del Pueblo
                                    </Text>
                                </View>
                                <View className="w-[1px] h-12 bg-gray-100" />
                                <View className="items-center px-6">
                                    <Text className="text-4xl font-black text-secondary-dark">
                                        {snapshot.impostors}
                                    </Text>
                                    <Text className="text-gray-500 font-bold text-[11px] uppercase tracking-wider mt-1">
                                        {snapshot.impostors === 1 ? "Infiltrao" : "Infiltraos"}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View className="w-full">
                            <Button label="SIGUIENTE RONDA" size="xl" onPress={handleNext} className="h-20" />
                        </View>
                    </MotiView>
                </View>
            </SafeAreaView>
        </View>
    );
}
