import { useEffect } from "react";
import { BackHandler, View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import Skull from "lucide-react-native/icons/skull";
import Trophy from "lucide-react-native/icons/trophy";
import { useGameStore } from "../../store/useGameStore";
import { useGameGuard } from "../../hooks/useGameGuard";
import { useHaptics } from "../../hooks/useHaptics";
import { Button } from "../../components/Button";
import { GRADIENTS } from "../../constants/theme";

/**
 * La revelación final.
 *
 * Antes esto no existía: la app decía quién ganó y nada más. Si el Pueblo
 * perdía, el grupo nunca se enteraba de quién lo había engañado ni cuál era la
 * palabra, que es justamente el momento por el que se juega.
 */
export default function ResultScreen() {
    const ready = useGameGuard("result");

    const players = useGameStore((s) => s.players);
    const winner = useGameStore((s) => s.winner);
    const secretWord = useGameStore((s) => s.secretWord);
    const lastGuessWasRight = useGameStore((s) => s.lastGuessWasRight);
    const scores = useGameStore((s) => s.scores);
    const gamesPlayed = useGameStore((s) => s.gamesPlayed);
    const resetGame = useGameStore((s) => s.resetGame);
    const haptics = useHaptics();

    // La partida terminó: atrás equivale a arrancar otra, no a dejar estado viejo.
    // Va antes del early return: los hooks tienen que correr en el mismo orden
    // en cada render.
    useEffect(() => {
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            router.dismissAll();
            useGameStore.getState().resetGame();
            return true;
        });
        return () => subscription.remove();
    }, []);

    if (!ready) return null;

    const civilWin = winner === "Civiles";
    const impostors = players.filter((p) => p.role === "Impostor");
    const ranking = [...scores].sort((a, b) => b.points - a.points);

    const handleNewGame = () => {
        haptics.medium();
        // Primero navegar y después limpiar: al revés, la pantalla se
        // re-renderiza un instante con la partida ya borrada.
        //
        // `replace` desde acá dejaba abajo la partida entera: pantallas
        // montadas, cronómetros vivos y toques de "atrás" fantasma.
        // `dismissAll` desarma el stack de verdad.
        router.dismissAll();
        resetGame();
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient
                colors={civilWin ? ["#F5F3FF", "#FFFFFF"] : ["#FFFBEB", "#FFFFFF"]}
                style={{ position: "absolute", inset: 0 }}
            />

            <SafeAreaView className="flex-1">
                <ScrollView
                    className="flex-1 px-8"
                    contentContainerStyle={{ paddingTop: 24, paddingBottom: 40 }}
                    showsVerticalScrollIndicator={false}
                >
                    <MotiView
                        from={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", damping: 13 }}
                        className="items-center mb-8"
                    >
                        <View className="w-28 h-28 rounded-full items-center justify-center mb-6 overflow-hidden">
                            <LinearGradient
                                colors={civilWin ? GRADIENTS.primary : GRADIENTS.secondary}
                                style={{ position: "absolute", inset: 0 }}
                            />
                            {civilWin ? <Trophy size={56} color="white" /> : <Skull size={56} color="white" />}
                        </View>

                        <Text className="text-gray-400 font-black text-[11px] uppercase tracking-[4px] mb-2">
                            Resultado final
                        </Text>
                        <Text
                            className={`text-5xl font-black text-center tracking-tighter ${
                                civilWin ? "text-primary" : "text-secondary"
                            }`}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {civilWin ? "¡GANÓ EL PUEBLO!" : "¡GANÓ EL INFILTRAO!"}
                        </Text>
                    </MotiView>

                    <MotiView
                        from={{ opacity: 0, translateY: 16 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ delay: 250 }}
                        className="mb-5"
                    >
                        <View className="bg-white border border-gray-100 rounded-[32px] p-7 items-center">
                            <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[3px] mb-3">
                                La palabra era
                            </Text>
                            <Text
                                className="text-4xl font-black text-gray-900 tracking-tighter text-center"
                                numberOfLines={1}
                                adjustsFontSizeToFit
                            >
                                {secretWord?.toUpperCase()}
                            </Text>
                        </View>
                    </MotiView>

                    <MotiView
                        from={{ opacity: 0, translateY: 16 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ delay: 400 }}
                        className="mb-5"
                    >
                        <View className="bg-white border border-gray-100 rounded-[32px] p-7">
                            <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[3px] mb-4 text-center">
                                {impostors.length === 1 ? "El Infiltrao era" : "Los Infiltraos eran"}
                            </Text>
                            <View className="flex-row flex-wrap justify-center" style={{ gap: 8 }}>
                                {impostors.map((p) => (
                                    <View key={p.id} className="bg-secondary/10 px-5 py-3 rounded-2xl">
                                        <Text className="text-secondary-dark font-black text-lg">{p.name}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    </MotiView>

                    {lastGuessWasRight && (
                        <MotiView
                            from={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 550 }}
                            className="mb-5"
                        >
                            <View className="bg-secondary/10 border border-secondary/20 rounded-[28px] px-6 py-5">
                                <Text className="text-secondary-dark font-black text-center text-sm leading-6">
                                    Lo descubrieron, pero adivinó la palabra y se llevó la partida igual.
                                </Text>
                            </View>
                        </MotiView>
                    )}

                    {ranking.length > 0 && (
                        <MotiView
                            from={{ opacity: 0, translateY: 16 }}
                            animate={{ opacity: 1, translateY: 0 }}
                            transition={{ delay: 650 }}
                            className="mb-8"
                        >
                            <View className="bg-white border border-gray-100 rounded-[32px] p-7">
                                <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[3px] mb-4 text-center">
                                    Marcador · {gamesPlayed} {gamesPlayed === 1 ? "partida" : "partidas"}
                                </Text>
                                {ranking.map((row, i) => (
                                    <View
                                        key={row.name}
                                        className={`flex-row items-center justify-between py-2.5 ${
                                            i < ranking.length - 1 ? "border-b border-gray-50" : ""
                                        }`}
                                    >
                                        <Text
                                            className="font-bold text-gray-700 flex-1 mr-3"
                                            numberOfLines={1}
                                        >
                                            {row.name}
                                        </Text>
                                        <Text
                                            className="font-black text-lg text-primary"
                                            style={{ fontVariant: ["tabular-nums"] }}
                                        >
                                            {row.points}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </MotiView>
                    )}

                    <MotiView
                        from={{ opacity: 0, translateY: 24 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ delay: 800 }}
                    >
                        <Button label="OTRA PARTIDA" size="xl" onPress={handleNewGame} className="h-20" />
                    </MotiView>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}
