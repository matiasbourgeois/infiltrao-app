import { useEffect, useMemo, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDeckStore } from "../store/useDeckStore";
import { useGameStore } from "../store/useGameStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { DeckCard } from "../components/DeckCard";
import { Button } from "../components/Button";
import { router } from "expo-router";
import BookOpen from "lucide-react-native/icons/book-open";
import Settings from "lucide-react-native/icons/settings";
import Sparkles from "lucide-react-native/icons/sparkles";
import { COLORS } from "../constants/theme";
import { MotiView } from "moti";
import { LinearGradient } from "expo-linear-gradient";
import { useHaptics } from "../hooks/useHaptics";
import { INITIAL_DECKS } from "../data/decks";
import { Deck } from "../types/game";

export default function Home() {
    const customDecks = useDeckStore((s) => s.customDecks);
    const setDeck = useGameStore((s) => s.setDeck);
    const hasSeenIntro = useSettingsStore((s) => s.hasSeenIntro);
    const haptics = useHaptics();

    const { width } = useWindowDimensions();
    // En una tablet una tarjeta de 1000px de ancho no es una tarjeta.
    const cardWidth = Math.min(width - 48, 420);
    const spacer = Math.max(0, (width - cardWidth) / 2);

    const decks = useMemo(() => [...INITIAL_DECKS, ...customDecks], [customDecks]);
    const [selectedDeckId, setSelectedDeckId] = useState<string | null>(decks[0]?.id ?? null);

    // Si el mazo elegido se borró desde la biblioteca, el botón de jugar
    // quedaba habilitado y no hacía nada.
    useEffect(() => {
        if (!decks.some((d) => d.id === selectedDeckId)) {
            setSelectedDeckId(decks[0]?.id ?? null);
        }
    }, [decks, selectedDeckId]);

    const handleStartGame = () => {
        const deck = decks.find((d) => d.id === selectedDeckId);
        if (!deck) return;
        setDeck(deck);
        haptics.success();
        router.push("/game/setup");
    };

    const renderDeck = ({ item }: { item: Deck | null }) => (
        <View style={{ width: cardWidth, marginRight: 16 }}>
            <DeckCard
                deck={item}
                isPlaceholder={item === null}
                isSelected={item !== null && selectedDeckId === item.id}
                onPress={() => (item ? setSelectedDeckId(item.id) : router.push("/decks/create"))}
                variant="carousel"
            />
        </View>
    );

    return (
        <View className="flex-1 bg-white">
            <View style={StyleSheet.absoluteFillObject}>
                <LinearGradient colors={["#F5F3FF", "#FFFFFF"]} style={{ flex: 1 }} />
                {/*
                 * Dos burbujas animadas, no dieciocho: antes cada tarjeta del
                 * carrusel traía su propia animación infinita y la home mantenía
                 * diecinueve corriendo a la vez.
                 */}
                <MotiView
                    from={{ scale: 1, opacity: 0.1, translateX: -200, translateY: -200 }}
                    animate={{ scale: 1.5, opacity: 0.2, translateX: 0, translateY: 0 }}
                    transition={{ duration: 10000, loop: true, type: "timing", repeatReverse: true }}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: 400,
                        height: 400,
                        borderRadius: 200,
                        backgroundColor: COLORS.primary.DEFAULT,
                    }}
                />
                <MotiView
                    from={{ scale: 1.2, opacity: 0.1, translateX: 200, translateY: 400 }}
                    animate={{ scale: 1.8, opacity: 0.15, translateX: 0, translateY: 200 }}
                    transition={{ duration: 12000, loop: true, type: "timing", repeatReverse: true }}
                    style={{
                        position: "absolute",
                        top: 0,
                        right: 0,
                        width: 350,
                        height: 350,
                        borderRadius: 175,
                        backgroundColor: COLORS.secondary.DEFAULT,
                    }}
                />
            </View>

            <SafeAreaView className="flex-1">
                <View className="flex-1">
                    <View className="px-8 pt-6 flex-row justify-between items-center mb-7">
                        <View className="flex-row items-center flex-1 mr-3">
                            <View className="bg-primary/10 p-2 rounded-xl mr-3">
                                <Sparkles size={24} color={COLORS.primary.DEFAULT} />
                            </View>
                            <View className="flex-1">
                                <Text className="text-3xl font-black text-gray-900 tracking-tighter">INFILTRAO</Text>
                                <Text className="text-primary font-bold text-[10px] uppercase tracking-[3px]">
                                    Encontrá al Infiltrao
                                </Text>
                            </View>
                        </View>

                        <View className="flex-row" style={{ gap: 10 }}>
                            <IconButton
                                label="Cómo se juega"
                                onPress={() => {
                                    haptics.light();
                                    router.push("/rules");
                                }}
                            >
                                <BookOpen size={22} color={COLORS.gray[800]} />
                            </IconButton>
                            <IconButton
                                label="Ajustes"
                                onPress={() => {
                                    haptics.light();
                                    router.push("/settings");
                                }}
                            >
                                <Settings size={22} color={COLORS.gray[800]} />
                            </IconButton>
                        </View>
                    </View>

                    <View className="px-8 mb-7">
                        <Text className="text-5xl font-black text-gray-900 tracking-tighter leading-[50px]">
                            Desconfiá de{"\n"}
                            <Text className="text-primary">tus amigos.</Text>
                        </Text>
                        {!hasSeenIntro && (
                            <TouchableOpacity
                                onPress={() => router.push("/rules")}
                                accessibilityRole="button"
                                className="flex-row items-center mt-4 bg-white/80 self-start px-4 py-2.5 rounded-full border border-primary/20"
                            >
                                <BookOpen size={14} color={COLORS.primary.DEFAULT} />
                                <Text className="text-primary font-black text-xs ml-2">
                                    ¿Primera vez? Leé cómo se juega
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <View className="flex-1">
                        <FlatList
                            horizontal
                            data={[...decks, null]}
                            keyExtractor={(item, i) => item?.id ?? `new-${i}`}
                            renderItem={renderDeck}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ paddingHorizontal: spacer, paddingBottom: 16 }}
                            snapToInterval={cardWidth + 16}
                            decelerationRate="fast"
                            initialNumToRender={3}
                            windowSize={5}
                            removeClippedSubviews
                        />
                    </View>

                    <View className="px-8 pb-10 pt-4">
                        <Button
                            label="¡A JUGAR!"
                            size="xl"
                            onPress={handleStartGame}
                            disabled={!selectedDeckId}
                            className="h-20"
                        />
                        <TouchableOpacity
                            onPress={() => router.push("/decks")}
                            accessibilityRole="button"
                            accessibilityLabel="Mis mazos"
                            hitSlop={12}
                            className="mt-4 items-center py-3"
                        >
                            <Text className="text-gray-500 font-black text-xs uppercase tracking-[4px]">
                                Mis mazos
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}

function IconButton({
    children,
    label,
    onPress,
}: {
    children: React.ReactNode;
    label: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            hitSlop={8}
            // 42px (w-12 con rem=14) queda por debajo del mínimo táctil de las
            // dos plataformas, así que el tamaño va explícito.
            style={{ width: 48, height: 48 }}
            className="bg-white rounded-2xl items-center justify-center border border-gray-100"
        >
            {children}
        </TouchableOpacity>
    );
}
