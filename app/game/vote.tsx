import { useRef, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGameStore } from "../../store/useGameStore";
import { Button } from "../../components/Button";
import { router } from "expo-router";
import CheckCircle2 from "lucide-react-native/icons/circle-check";
import User from "lucide-react-native/icons/user";
import Users from "lucide-react-native/icons/users";
import { COLORS } from "../../constants/theme";
import { MotiView } from "moti";
import { LinearGradient } from "expo-linear-gradient";
import { useHaptics } from "../../hooks/useHaptics";
import { useAbandonGame, useGameGuard } from "../../hooks/useGameGuard";
import { alive } from "../../game/engine";

export default function GameVote() {
    const ready = useGameGuard("playing");
    useAbandonGame();

    const players = useGameStore((s) => s.players);
    const roundNumber = useGameStore((s) => s.roundNumber);
    const castVote = useGameStore((s) => s.castVote);
    const haptics = useHaptics();

    const [selectedId, setSelectedId] = useState<number | null>(null);
    // La navegación es diferida, así que el botón sigue vivo un commit más y un
    // segundo voto volvería a sumar el punto de la partida.
    const voted = useRef(false);

    if (!ready) return null;

    const inPlay = alive(players);

    const handleConfirm = () => {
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
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#FDFCFE", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <View className="flex-1 px-8 pt-6">
                    <View className="mb-8 flex-row items-center justify-between">
                        <View className="flex-1 mr-3">
                            <Text className="text-4xl font-black text-gray-900 tracking-tighter">Votación</Text>
                            <Text className="text-secondary-dark font-black text-[11px] uppercase tracking-[4px]">
                                {roundNumber > 1 ? `Ronda ${roundNumber} · ` : ""}¿Quién es el Infiltrao?
                            </Text>
                        </View>
                        <View className="bg-secondary/10 p-3 rounded-2xl">
                            <Users size={24} color={COLORS.secondary.DEFAULT} />
                        </View>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} className="flex-1" contentContainerStyle={{ paddingBottom: 24 }}>
                        <View className="bg-gray-50 p-6 rounded-[32px] border border-gray-100 mb-7">
                            <Text className="text-gray-600 font-medium leading-6">
                                Debatan y elijan a un sospechoso.{" "}
                                <Text className="font-black text-gray-700">Se elimina uno por ronda.</Text> El
                                Pueblo gana cuando no quede ningún Infiltrao; los Infiltraos ganan cuando
                                igualen en número al Pueblo.
                            </Text>
                        </View>

                        <View className="flex-row flex-wrap justify-between">
                            {inPlay.map((player) => {
                                const isSelected = selectedId === player.id;
                                return (
                                    <MotiView
                                        key={player.id}
                                        style={{ width: "48%" }}
                                        animate={{ scale: isSelected ? 1.03 : 1 }}
                                    >
                                        <TouchableOpacity
                                            onPress={() => {
                                                haptics.light();
                                                setSelectedId(player.id);
                                            }}
                                            activeOpacity={0.9}
                                            accessibilityRole="button"
                                            accessibilityState={{ selected: isSelected }}
                                            accessibilityLabel={`Votar a ${player.name}`}
                                            className={`aspect-[4/5] rounded-[36px] mb-4 p-5 items-center justify-center border-4 bg-white ${
                                                isSelected ? "border-secondary" : "border-gray-50"
                                            }`}
                                        >
                                            <View
                                                className={`w-16 h-16 rounded-full items-center justify-center mb-3 ${
                                                    isSelected ? "bg-secondary/10" : "bg-gray-50"
                                                }`}
                                            >
                                                <User
                                                    size={34}
                                                    color={isSelected ? COLORS.secondary.DEFAULT : COLORS.gray[300]}
                                                />
                                            </View>
                                            <Text
                                                className={`text-lg font-black text-center ${
                                                    isSelected ? "text-gray-900" : "text-gray-500"
                                                }`}
                                                numberOfLines={2}
                                                adjustsFontSizeToFit
                                            >
                                                {player.name}
                                            </Text>
                                            {isSelected && (
                                                <MotiView
                                                    from={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    className="absolute top-3 right-3 bg-secondary rounded-full p-1"
                                                >
                                                    <CheckCircle2 size={22} color="white" />
                                                </MotiView>
                                            )}
                                        </TouchableOpacity>
                                    </MotiView>
                                );
                            })}
                        </View>
                    </ScrollView>

                    <View className="pb-10 pt-4">
                        <Button
                            label="CONFIRMAR VOTO"
                            variant="secondary"
                            size="xl"
                            disabled={selectedId === null}
                            onPress={handleConfirm}
                            icon={<CheckCircle2 size={24} color="white" />}
                            className="h-20"
                        />
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}
