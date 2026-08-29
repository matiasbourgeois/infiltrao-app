import { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGameStore } from "../../store/useGameStore";
import { Button } from "../../components/Button";
import { router } from "expo-router";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Fingerprint from "lucide-react-native/icons/fingerprint-pattern";
import { COLORS, GRADIENTS } from "../../constants/theme";
import { MotiView } from "moti";
import { useHaptics } from "../../hooks/useHaptics";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { LinearGradient } from "expo-linear-gradient";

type Step = "handoff" | "hidden" | "shown";

export default function RoleReveal() {
    const ready = useGameGuard("reveal");
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const currentPlayerIndex = useGameStore((s) => s.currentPlayerIndex);
    const nextPlayer = useGameStore((s) => s.nextPlayer);
    const haptics = useHaptics();

    // Arranca en "handoff" para que el primero también tenga que confirmar que
    // es él: si no, el que configuró la partida ya está mirando la carta.
    const [step, setStep] = useState<Step>("handoff");

    if (!ready) return null;

    const player = players[currentPlayerIndex];
    if (!player) return null;

    const isLast = currentPlayerIndex >= players.length - 1;

    const handleNext = () => {
        haptics.medium();
        if (isLast) {
            router.replace("/game/starting");
        } else {
            nextPlayer();
            setStep("handoff");
        }
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#FDFCFE", "#F5F3FF"]} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <View className="flex-1 px-8 pt-6">
                    <View
                        className="flex-row h-1.5 bg-gray-100 rounded-full mb-8 overflow-hidden"
                        accessibilityRole="progressbar"
                        accessibilityLabel={`Jugador ${currentPlayerIndex + 1} de ${players.length}`}
                        accessibilityValue={{ min: 1, max: players.length, now: currentPlayerIndex + 1 }}
                    >
                        <MotiView
                            animate={{ width: `${((currentPlayerIndex + 1) / players.length) * 100}%` }}
                            transition={{ type: "spring", damping: 15 }}
                            className="h-full bg-primary"
                        />
                    </View>

                    {step === "handoff" ? (
                        <Handoff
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
                            <View className="mb-6 items-center">
                                <View className="bg-primary/10 px-6 py-2 rounded-full mb-3">
                                    <Text className="text-primary font-black text-[11px] uppercase tracking-[4px]">
                                        Jugador {currentPlayerIndex + 1} de {players.length}
                                    </Text>
                                </View>
                                <Text
                                    className="text-4xl font-black text-gray-900 tracking-tighter"
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                >
                                    {player.name.toUpperCase()}
                                </Text>
                            </View>

                            <View className="flex-1 justify-center items-center py-4">
                                {step === "hidden" ? (
                                    <HiddenCard
                                        onReveal={() => {
                                            haptics.heavy();
                                            setStep("shown");
                                        }}
                                    />
                                ) : (
                                    <RoleCard
                                        isImpostor={player.role === "Impostor"}
                                        secretWord={player.secretWord}
                                    />
                                )}
                            </View>

                            <View className="pb-8 pt-4 min-h-[100px] justify-end">
                                {step === "shown" && (
                                    <MotiView from={{ opacity: 0, translateY: 20 }} animate={{ opacity: 1, translateY: 0 }}>
                                        <Button
                                            label={isLast ? "EMPEZAR LA RONDA" : "LISTO, PASAR EL CELU"}
                                            size="xl"
                                            onPress={handleNext}
                                            // El color del botón era el del rol, así que la variante
                                            // delataba quién era infiltrado desde el otro lado de la
                                            // mesa. Ahora es siempre la misma.
                                            variant="primary"
                                            icon={<ArrowRight size={24} color="white" />}
                                            className="h-20"
                                        />
                                    </MotiView>
                                )}
                            </View>
                        </>
                    )}
                </View>
            </SafeAreaView>
        </View>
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
        <View className="flex-1 justify-center items-center">
            <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full items-center">
                <Text className="text-gray-500 font-black text-[11px] uppercase tracking-[4px] mb-4">
                    Pasale el celular a
                </Text>
                <Text
                    className="text-5xl font-black text-gray-900 tracking-tighter text-center mb-3"
                    numberOfLines={2}
                    adjustsFontSizeToFit
                >
                    {name.toUpperCase()}
                </Text>
                <Text className="text-gray-500 font-bold text-xs mb-12">
                    Jugador {index + 1} de {total}
                </Text>

                <View className="w-full px-2">
                    <Button label={`SOY ${name.toUpperCase()}`} size="xl" onPress={onReady} className="h-20" />
                </View>

                <Text className="text-gray-500 font-medium text-xs text-center mt-8 px-8 leading-5">
                    Que nadie más mire la pantalla hasta que pases el celu.
                </Text>
            </MotiView>
        </View>
    );
}

function HiddenCard({ onReveal }: { onReveal: () => void }) {
    return (
        <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full">
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={onReveal}
                accessibilityRole="button"
                accessibilityLabel="Revelar mi rol"
                className="w-full bg-white border border-gray-100 rounded-[48px] p-10 min-h-[350px] items-center justify-center"
                style={{
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 12 },
                    shadowOpacity: 0.12,
                    shadowRadius: 24,
                    elevation: 10,
                }}
            >
                <View className="bg-primary/5 p-8 rounded-full mb-6">
                    <Fingerprint size={80} color={COLORS.primary.DEFAULT} opacity={0.6} />
                </View>
                <Text className="text-3xl font-black text-gray-900 text-center px-4 tracking-tighter">
                    TOCÁ PARA{"\n"}REVELAR
                </Text>
                <View className="mt-6 px-6 bg-gray-50 py-2.5 rounded-2xl">
                    <Text className="text-gray-500 text-center font-bold text-[11px]">
                        SÓLO VOS PODÉS VER ESTO
                    </Text>
                </View>
            </TouchableOpacity>
        </MotiView>
    );
}

/**
 * La carta revelada.
 *
 * Las dos versiones son idénticas en color, forma, ícono y masa visual: mismo
 * gradiente, mismo panel blanco del mismo tamaño, mismo bloque de texto abajo.
 *
 * No alcanza con igualar el color. Antes el civil tenía un panel blanco grande
 * con la palabra y el infiltrado un bloque oscuro con instrucciones: desde el
 * otro lado de la mesa no se lee, se ve *rectángulo claro = civil, rectángulo
 * oscuro = infiltrao*. Por lo mismo el ícono es el mismo para los dos, y el
 * rótulo de arriba no cambia de largo según el rol.
 */
function RoleCard({ isImpostor, secretWord }: { isImpostor: boolean; secretWord: string | null }) {
    return (
        <MotiView from={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full">
            <View className="w-full rounded-[48px] overflow-hidden min-h-[400px]">
                <LinearGradient colors={GRADIENTS.primary} style={{ position: "absolute", inset: 0 }} />
                <View className="p-10 items-center justify-center flex-1">
                    <MotiView
                        from={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", damping: 12 }}
                        className="bg-white/20 p-6 rounded-full mb-5"
                    >
                        <Fingerprint size={60} color="white" />
                    </MotiView>

                    <Text className="text-white/70 font-black uppercase tracking-[5px] text-[11px] mb-3">
                        Tu palabra clave
                    </Text>

                    <View className="bg-white w-full py-6 px-4 rounded-[32px] items-center justify-center border-b-8 border-gray-100 min-h-[92px]">
                        <Text
                            className="text-4xl font-black text-primary tracking-tighter text-center"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {isImpostor ? "NO TENÉS" : secretWord?.toUpperCase()}
                        </Text>
                    </View>

                    {/*
                     * Alto fijo, no mínimo. Los dos textos tienen largo distinto
                     * y en algunos anchos caían en distinta cantidad de líneas,
                     * así que la tarjeta cambiaba de alto según el rol y su
                     * borde se corría contra la barra de progreso de arriba.
                     */}
                    <View className="bg-black/20 px-5 rounded-[24px] border border-white/20 w-full mt-5 h-[116px] justify-center">
                        <Text
                            className="text-white/90 font-bold text-center text-sm leading-6"
                            maxFontSizeMultiplier={1.2}
                        >
                            {isImpostor
                                ? "Sos el Infiltrao: no sabés la palabra. Escuchá, disimulá y tratá de deducirla. Si te votan, podés arriesgarla y robarles la partida."
                                : "Decí una palabra relacionada, pero no tan obvia. Si votan al Infiltrao, él todavía puede arriesgar la palabra y robarles la partida."}
                        </Text>
                    </View>
                </View>
            </View>
        </MotiView>
    );
}
