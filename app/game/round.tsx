import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, Modal, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGameStore } from "../../store/useGameStore";
import { Button } from "../../components/Button";
import { router } from "expo-router";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Clock from "lucide-react-native/icons/clock";
import Eye from "lucide-react-native/icons/eye";
import HelpCircle from "lucide-react-native/icons/circle-question-mark";
import Play from "lucide-react-native/icons/play";
import { COLORS, GRADIENTS, SHADOWS } from "../../constants/theme";
import { MotiView } from "moti";
import { LinearGradient } from "expo-linear-gradient";
import { useHaptics } from "../../hooks/useHaptics";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { useKeepAwake } from "expo-keep-awake";
import { alive } from "../../game/engine";

export default function GameRound() {
    const ready = useGameGuard("playing");
    useAbandonGame();
    // El celular queda sobre la mesa haciendo de reloj: si se apaga la
    // pantalla, alguien tiene que desbloquearlo para ver cuánto queda.
    useKeepAwake();

    const players = useGameStore((s) => s.players);
    const timerSeconds = useGameStore((s) => s.timerSeconds);
    const roundNumber = useGameStore((s) => s.roundNumber);
    const startingPlayerId = useGameStore((s) => s.startingPlayerId);
    const haptics = useHaptics();

    // El "olvidadizo" ya no es una grilla que muestra el rol de cualquiera con
    // un toque: hay que confirmar la identidad primero.
    const [peekId, setPeekId] = useState<number | null>(null);
    const [peekConfirmed, setPeekConfirmed] = useState(false);

    /**
     * Avisa por vibración en la cuenta regresiva y al terminar.
     *
     * El teléfono queda sobre la mesa haciendo de reloj, así que nadie lo está
     * mirando: antes llegaba a 0:00 y no pasaba absolutamente nada. El aviso
     * dispara al cambiar el segundo mostrado, no dentro del intervalo, así que
     * no depende de con qué frecuencia corra el reloj.
     */
    useEffect(() => {
        if (timerSeconds === 0) haptics.warning();
        else if (timerSeconds <= 10) haptics.light();
    }, [timerSeconds, haptics]);

    if (!ready) return null;

    const inPlay = alive(players);
    const starter = players.find((p) => p.id === startingPlayerId);
    const peekPlayer = players.find((p) => p.id === peekId) ?? null;
    const isExpiring = timerSeconds <= 30;
    const isOver = timerSeconds === 0;

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
    };

    const closePeek = () => {
        setPeekId(null);
        setPeekConfirmed(false);
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#FDFCFE", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <View className="flex-1 px-8 pt-6">
                    <View className="mb-8">
                        <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                            <View className="rounded-[48px] overflow-hidden" style={SHADOWS.premium}>
                                <LinearGradient
                                    colors={isExpiring ? (["#EF4444", "#B91C1C"] as const) : GRADIENTS.primary}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={{ padding: 40, alignItems: "center" }}
                                >
                                    <View className="flex-row items-center mb-3">
                                        <Clock size={18} color="white" opacity={0.6} />
                                        <Text className="text-white/60 font-black text-[11px] uppercase tracking-[4px] ml-2">
                                            {isOver ? "Se acabó el tiempo" : "Tiempo restante"}
                                        </Text>
                                    </View>
                                    <Text
                                        className="text-white text-8xl font-black tracking-tighter"
                                        accessibilityLabel={`Tiempo restante: ${formatTime(timerSeconds)}`}
                                        accessibilityLiveRegion={isOver ? "assertive" : "none"}
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                        // Con la fuente del sistema en grande, 84px se partía y
                                        // reventaba la tarjeta.
                                        maxFontSizeMultiplier={1.2}
                                    >
                                        {formatTime(timerSeconds)}
                                    </Text>
                                    {roundNumber > 1 && (
                                        <Text className="text-white/50 font-bold text-[11px] uppercase tracking-[3px] mt-2">
                                            Ronda {roundNumber}
                                        </Text>
                                    )}
                                </LinearGradient>
                            </View>
                        </MotiView>

                        {starter && !isOver && (
                            <View className="flex-row items-center justify-center mt-4 bg-primary/5 self-center px-5 py-2 rounded-full">
                                <Play size={12} color={COLORS.primary.DEFAULT} />
                                <Text className="text-primary font-bold text-xs ml-2">
                                    Empieza {starter.name}
                                </Text>
                            </View>
                        )}
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
                        <View className="mb-8 bg-gray-50 p-7 rounded-[40px] border border-gray-100">
                            <View className="flex-row items-center mb-3">
                                <View className="w-10 h-10 rounded-2xl bg-primary/10 items-center justify-center">
                                    <HelpCircle size={20} color={COLORS.primary.DEFAULT} />
                                </View>
                                <Text className="text-gray-900 text-xl font-black tracking-tight ml-3">Cómo sigue</Text>
                            </View>
                            <Text className="text-gray-600 font-medium leading-6">
                                Cada uno dice <Text className="font-black text-gray-700">una sola palabra</Text>{" "}
                                relacionada con la clave, sin repetir las que ya dijeron. El{" "}
                                <Text className="text-secondary-dark font-black">Infiltrao</Text> no la conoce y tiene
                                que disimular. Cuando termine la vuelta, debatan y voten.
                            </Text>
                        </View>

                        <View className="mb-8">
                            <Text className="text-2xl font-black text-gray-900 tracking-tight mb-2">
                                ¿Te olvidaste la palabra?
                            </Text>
                            <Text className="text-gray-500 font-medium text-sm mb-5 leading-5">
                                Tocá tu nombre. Te va a pedir que confirmes que sos vos antes de mostrarte
                                nada.
                            </Text>

                            <View className="flex-row flex-wrap" style={{ gap: 10 }}>
                                {inPlay.map((player) => (
                                    <TouchableOpacity
                                        key={player.id}
                                        onPress={() => {
                                            haptics.light();
                                            setPeekId(player.id);
                                            setPeekConfirmed(false);
                                        }}
                                        activeOpacity={0.8}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Recordar la palabra de ${player.name}`}
                                        style={{ width: "48%" }}
                                        className="bg-white border border-gray-100 px-5 py-5 rounded-[28px] flex-row items-center justify-between"
                                    >
                                        <Text
                                            className="font-black text-gray-700 text-sm flex-1 mr-2"
                                            numberOfLines={1}
                                        >
                                            {player.name}
                                        </Text>
                                        <Eye size={18} color={COLORS.primary.DEFAULT} />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </ScrollView>

                    <View className="pb-10 pt-4">
                        <Button
                            label="IR A VOTAR"
                            variant="secondary"
                            size="xl"
                            onPress={() => {
                                haptics.medium();
                                router.replace("/game/vote");
                            }}
                            icon={<ArrowRight size={24} color="white" />}
                            className="h-20"
                        />
                    </View>
                </View>
            </SafeAreaView>

            <Modal
                visible={peekPlayer !== null}
                transparent
                animationType="fade"
                statusBarTranslucent
                navigationBarTranslucent
                onRequestClose={closePeek}
            >
                <View className="flex-1 bg-black/70 items-center justify-center p-8">
                    <MotiView
                        from={{ scale: 0.92, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="w-full bg-white rounded-[48px] p-9 items-center"
                    >
                        {!peekConfirmed ? (
                            <>
                                <Text className="text-gray-500 font-black text-[11px] uppercase tracking-[4px] mb-2">
                                    Confirmá que sos
                                </Text>
                                <Text
                                    className="text-4xl font-black text-gray-900 mb-3 tracking-tighter text-center"
                                    numberOfLines={2}
                                    adjustsFontSizeToFit
                                >
                                    {peekPlayer?.name.toUpperCase()}
                                </Text>
                                {/* Antes esto decía "vas a ver su rol y su
                                    palabra", o sea que le anunciaba el premio a
                                    quien estuviera tocando el nombre de otro. */}
                                <Text className="text-gray-500 font-medium text-center text-sm leading-5 mb-8 px-2">
                                    Si no sos vos, cancelá. La mesa te está viendo.
                                </Text>
                                <View className="w-full">
                                    <Button
                                        label="SÍ, SOY YO"
                                        size="xl"
                                        className="h-16"
                                        onPress={() => {
                                            haptics.heavy();
                                            setPeekConfirmed(true);
                                        }}
                                    />
                                </View>
                                <TouchableOpacity
                                    onPress={closePeek}
                                    className="mt-5 py-3 px-6"
                                    hitSlop={12}
                                    accessibilityRole="button"
                                    accessibilityLabel="Cancelar"
                                >
                                    <Text className="text-gray-500 font-black text-xs uppercase tracking-[3px]">
                                        Cancelar
                                    </Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                {/*
                                 * Los dos roles comparten cromática, tamaño y
                                 * forma. Antes el civil era un bloque violeta y
                                 * el infiltrado uno ámbar: no hacía falta leer
                                 * nada, y esta pantalla se abre en plena mesa,
                                 * no con el celular entre las manos.
                                 *
                                 * Al infiltrado tampoco le hace falta que le
                                 * repitan que lo es: lo que vino a buscar acá es
                                 * la palabra, y él no tiene.
                                 */}
                                <Text className="text-gray-500 font-black text-[11px] uppercase tracking-[4px] mb-6">
                                    Tu palabra
                                </Text>

                                <View className="w-full rounded-[32px] overflow-hidden">
                                    <LinearGradient
                                        colors={GRADIENTS.primary}
                                        style={{ paddingVertical: 30, paddingHorizontal: 16, alignItems: "center" }}
                                    >
                                        <Text
                                            className="text-4xl font-black text-white tracking-tighter text-center"
                                            numberOfLines={1}
                                            adjustsFontSizeToFit
                                        >
                                            {peekPlayer?.secretWord?.toUpperCase() ?? "NO TENÉS"}
                                        </Text>
                                    </LinearGradient>
                                </View>

                                <View className="w-full mt-8">
                                    <Button label="LISTO, TAPAR" size="xl" className="h-16" onPress={closePeek} />
                                </View>
                            </>
                        )}
                    </MotiView>
                </View>
            </Modal>
        </View>
    );
}
