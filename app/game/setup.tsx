import { useEffect, useState } from "react";
import {
    Alert,
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Image,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useGameStore } from "../../store/useGameStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { Button } from "../../components/Button";
import { router } from "expo-router";
import AlertTriangle from "lucide-react-native/icons/triangle-alert";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Clock from "lucide-react-native/icons/clock";
import PenLine from "lucide-react-native/icons/pen-line";
import Sparkles from "lucide-react-native/icons/sparkles";
import UserX from "lucide-react-native/icons/user-x";
import Users from "lucide-react-native/icons/users";
import { COLORS, GRADIENTS } from "../../constants/theme";
import { useHaptics } from "../../hooks/useHaptics";
import { LinearGradient } from "expo-linear-gradient";
import {
    DURATION_OPTIONS,
    duplicateNames,
    maxImpostorsFor,
    MAX_PLAYERS,
    MIN_PLAYERS,
} from "../../game/engine";

const PLAYER_OPTIONS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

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
    const insets = useSafeAreaInsets();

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

    const handleStart = () => {
        if (!canStart) {
            haptics.error();
            return;
        }
        setPlayerNames(localNames);

        if (!startGame()) {
            // Único caso posible hoy: el Modo Familiar dejó el mazo sin
            // palabras. Antes esto era un `haptics.error()` y nada más — el
            // botón simplemente no hacía nada y no había forma de saber por qué.
            haptics.error();
            Alert.alert(
                "No hay palabras para jugar",
                familyMode
                    ? `"${currentDeck?.name}" no tiene palabras aptas para el Modo Familiar. Probá con otro mazo o apagá el modo en Ajustes.`
                    : `"${currentDeck?.name}" se quedó sin palabras. Probá con otro mazo.`,
                [{ text: "Entendido" }]
            );
            return;
        }

        haptics.success();
        router.replace("/game/role-reveal");
    };

    const updateName = (index: number, text: string) => {
        setLocalNames((prev) => prev.map((n, i) => (i === index ? text : n)));
    };

    const deckIsImage = currentDeck?.icon.startsWith("file://") || currentDeck?.icon.startsWith("http");

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#FDFCFE", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            {/*
             * El KeyboardAvoidingView va por fuera del SafeAreaView: adentro,
             * su marco ya venía desplazado por el inset superior y con
             * behavior="padding" desplazaba de más. En Android, `height` es poco
             * confiable bajo edge-to-edge, así que lo dejamos sin behavior.
             */}
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={insets.top}
                className="flex-1"
            >
                <SafeAreaView className="flex-1">
                    <View className="flex-1 px-8 pt-6">
                        <View className="flex-row items-center mb-8">
                            <TouchableOpacity
                                onPress={() => {
                                    haptics.light();
                                    if (router.canGoBack()) router.back();
                                    else router.replace("/");
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Volver"
                                hitSlop={10}
                                style={{ width: 48, height: 48 }}
                                className="bg-white rounded-2xl items-center justify-center border border-gray-100"
                            >
                                <ChevronLeft size={24} color={COLORS.gray[900]} />
                            </TouchableOpacity>
                            <View className="ml-5">
                                <Text className="text-4xl font-black text-gray-900 tracking-tighter">Partida</Text>
                                <Text className="text-primary font-bold text-[11px] uppercase tracking-[4px]">
                                    Configuración
                                </Text>
                            </View>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            className="flex-1"
                            contentContainerStyle={{ paddingBottom: 40 }}
                            keyboardShouldPersistTaps="handled"
                        >
                            {/* Mazo elegido */}
                            <View className="mb-9 rounded-[44px] overflow-hidden">
                                <LinearGradient
                                    colors={GRADIENTS.primary}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={{ padding: 32 }}
                                >
                                    <View className="flex-row items-center mb-4">
                                        <View className="bg-white/20 p-2 rounded-lg">
                                            <Sparkles size={16} color="white" />
                                        </View>
                                        <Text className="text-white/60 font-black text-[10px] uppercase tracking-[3px] ml-3">
                                            Mazo seleccionado
                                        </Text>
                                    </View>
                                    <View className="flex-row items-center">
                                        {deckIsImage ? (
                                            <Image
                                                source={{ uri: currentDeck!.icon }}
                                                style={{ width: 48, height: 48, borderRadius: 12, marginRight: 16 }}
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <Text className="text-5xl mr-4">{currentDeck?.icon}</Text>
                                        )}
                                        <Text
                                            className="text-white text-3xl font-black flex-1"
                                            numberOfLines={2}
                                            adjustsFontSizeToFit
                                        >
                                            {currentDeck?.name}
                                        </Text>
                                    </View>
                                    {currentDeck?.audience && (
                                        <View className="flex-row items-start mt-5 bg-black/20 rounded-2xl p-4">
                                            <AlertTriangle size={16} color="white" />
                                            <Text className="text-white/80 font-medium text-xs leading-5 ml-3 flex-1">
                                                {currentDeck.audience}
                                            </Text>
                                        </View>
                                    )}
                                </LinearGradient>
                            </View>

                            {/* Jugadores */}
                            <Section icon={<Users size={22} color={COLORS.primary.DEFAULT} />} title="¿Cuántos juegan?">
                                <View className="flex-row flex-wrap" style={{ gap: 10 }}>
                                    {PLAYER_OPTIONS.map((num) => (
                                        <TouchableOpacity
                                            key={num}
                                            onPress={() => {
                                                setPlayerCount(num);
                                                haptics.light();
                                            }}
                                            accessibilityRole="button"
                                            accessibilityState={{ selected: playerCount === num }}
                                            accessibilityLabel={`${num} jugadores`}
                                            style={{ width: "22%", aspectRatio: 1 }}
                                            className={`items-center justify-center rounded-3xl border ${
                                                playerCount === num
                                                    ? "bg-primary border-primary"
                                                    : "bg-white border-gray-100"
                                            }`}
                                        >
                                            <Text
                                                className={`text-2xl font-black ${
                                                    playerCount === num ? "text-white" : "text-gray-500"
                                                }`}
                                                numberOfLines={1}
                                                adjustsFontSizeToFit
                                                maxFontSizeMultiplier={1.4}
                                            >
                                                {num}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </Section>

                            {/* Infiltraos */}
                            <Section
                                icon={<UserX size={22} color={COLORS.secondary.DEFAULT} />}
                                title="¿Cuántos Infiltraos?"
                            >
                                <View className="flex-row" style={{ gap: 12 }}>
                                    {[1, 2].map((num) => {
                                        const allowed = num <= maxImpostors;
                                        const selected = impostorCount === num;
                                        return (
                                            <TouchableOpacity
                                                key={num}
                                                disabled={!allowed}
                                                onPress={() => {
                                                    setImpostorCount(num);
                                                    haptics.light();
                                                }}
                                                accessibilityRole="button"
                                                accessibilityState={{ selected, disabled: !allowed }}
                                                className={`flex-1 h-20 items-center justify-center rounded-[28px] border ${
                                                    selected
                                                        ? "bg-secondary border-secondary"
                                                        : allowed
                                                          ? "bg-white border-gray-100"
                                                          : "bg-gray-50 border-gray-100"
                                                }`}
                                                style={{ opacity: allowed ? 1 : 0.45 }}
                                            >
                                                <Text
                                                    className={`text-lg font-black uppercase tracking-widest ${
                                                        selected ? "text-white" : "text-gray-500"
                                                    }`}
                                                    numberOfLines={1}
                                                    adjustsFontSizeToFit
                                                    maxFontSizeMultiplier={1.3}
                                                >
                                                    {num} {num > 1 ? "Infiltraos" : "Infiltrao"}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                                {maxImpostors < 2 && (
                                    <Text className="text-gray-500 font-medium text-xs leading-5 mt-3 px-1">
                                        Con {playerCount} jugadores, dos Infiltraos ganan demasiado rápido: con sacar
                                        a uno o dos del Pueblo ya empatan. Se habilita desde 7.
                                    </Text>
                                )}
                            </Section>

                            {/* Cronómetro */}
                            <Section icon={<Clock size={22} color={COLORS.primary.DEFAULT} />} title="Duración de la ronda">
                                <View className="flex-row flex-wrap" style={{ gap: 10 }}>
                                    {DURATION_OPTIONS.map((secs) => (
                                        <TouchableOpacity
                                            key={secs}
                                            onPress={() => {
                                                setTimerDuration(secs);
                                                haptics.light();
                                            }}
                                            accessibilityRole="button"
                                            accessibilityState={{ selected: timerDuration === secs }}
                                            className={`px-5 py-4 rounded-2xl border ${
                                                timerDuration === secs
                                                    ? "bg-primary border-primary"
                                                    : "bg-white border-gray-100"
                                            }`}
                                        >
                                            <Text
                                                className={`font-black ${
                                                    timerDuration === secs ? "text-white" : "text-gray-500"
                                                }`}
                                                numberOfLines={1}
                                                maxFontSizeMultiplier={1.3}
                                            >
                                                {secs < 60 ? `${secs}s` : `${secs / 60} min`}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <Text className="text-gray-500 font-medium text-xs leading-5 mt-3 px-1">
                                    Sugerido para {playerCount} jugadores: unos 20 segundos por cabeza.
                                </Text>
                            </Section>

                            {/* Nombres */}
                            <Section icon={<PenLine size={22} color={COLORS.gray[700]} />} title="Nombres">
                                <View className="bg-gray-50 p-5 rounded-[36px] border border-gray-100">
                                    {localNames.map((name, index) => {
                                        const isDupe =
                                            name.trim() !== "" && dupes.includes(name.trim().toLowerCase());
                                        return (
                                            <View
                                                key={index}
                                                className={`flex-row items-center mb-3 bg-white rounded-2xl p-3 border ${
                                                    isDupe ? "border-red-300" : "border-gray-100"
                                                }`}
                                            >
                                                <View className="w-10 h-10 bg-gray-50 rounded-xl items-center justify-center mr-4">
                                                    <Text className="text-gray-500 font-black">{index + 1}</Text>
                                                </View>
                                                <TextInput
                                                    className="flex-1 text-lg font-bold text-gray-800"
                                                    placeholder={`Jugador ${index + 1}`}
                                                    placeholderTextColor="#94A3B8"
                                                    value={name}
                                                    onChangeText={(text) => updateName(index, text)}
                                                    maxLength={14}
                                                    accessibilityLabel={`Nombre del jugador ${index + 1}`}
                                                />
                                            </View>
                                        );
                                    })}
                                </View>
                                {dupes.length > 0 && (
                                    <View className="flex-row items-start mt-3 px-1">
                                        <AlertTriangle size={14} color="#DC2626" />
                                        <Text className="text-red-500 font-bold text-xs leading-5 ml-2 flex-1">
                                            Hay nombres repetidos: en la votación van a aparecer dos tarjetas iguales
                                            y no van a saber a quién están votando.
                                        </Text>
                                    </View>
                                )}
                            </Section>
                        </ScrollView>

                        <View className="pb-10 pt-4">
                            <Button
                                label="REPARTIR ROLES"
                                size="xl"
                                onPress={handleStart}
                                disabled={!canStart}
                                className="h-20"
                            />
                        </View>
                    </View>
                </SafeAreaView>
            </KeyboardAvoidingView>
        </View>
    );
}

function Section({
    icon,
    title,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <View className="mb-9">
            <View className="flex-row items-center mb-5">
                <View className="w-12 h-12 bg-gray-50 rounded-2xl items-center justify-center mr-4">{icon}</View>
                <Text className="text-2xl font-black text-gray-900 tracking-tight flex-1" numberOfLines={2}>
                    {title}
                </Text>
            </View>
            {children}
        </View>
    );
}
