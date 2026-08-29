import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";
import { Badge } from "./Badge";
import { LinearGradient } from "expo-linear-gradient";
import { GRADIENTS, COLORS } from "../constants/theme";
import { MotiView } from "moti";
import { useHaptics } from "../hooks/useHaptics";
import PlusCircle from "lucide-react-native/icons/circle-plus";
import Sparkles from "lucide-react-native/icons/sparkles";
import { Deck } from "../types/game";
import { deckWordCount } from "../data/decks";
import { useDeckStore } from "../store/useDeckStore";
import { useSettingsStore } from "../store/useSettingsStore";

interface DeckCardProps {
    deck: Deck | null;
    isPlaceholder?: boolean;
    /** Sin handler la tarjeta se renderiza inerte, no como un botón que no hace nada. */
    onPress?: () => void;
    isSelected?: boolean;
    variant?: "carousel" | "list";
}

export const DeckCard: React.FC<DeckCardProps> = ({
    deck,
    isPlaceholder,
    onPress,
    isSelected,
    variant = "carousel",
}) => {
    const haptics = useHaptics();
    const isList = variant === "list";
    const customDecks = useDeckStore((s) => s.customDecks);
    const familyMode = useSettingsStore((s) => s.familyMode);

    const handlePress = () => {
        haptics.medium();
        onPress?.();
    };

    if (isPlaceholder) {
        return (
            <TouchableOpacity
                onPress={handlePress}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Crear un mazo nuevo"
                className={isList ? "w-full h-24" : "w-full h-96"}
            >
                <View className="flex-1 border-dashed border-2 border-primary/30 items-center justify-center bg-primary/5 rounded-[28px]">
                    <PlusCircle size={isList ? 28 : 56} color={COLORS.primary.DEFAULT} opacity={0.6} />
                    <Text className="text-primary font-black mt-3 tracking-widest text-base">CREAR MAZO</Text>
                </View>
            </TouchableOpacity>
        );
    }

    if (!deck) return null;

    const isImage = deck.icon.startsWith("file://") || deck.icon.startsWith("http");
    const wordCount = deckWordCount(deck, customDecks, familyMode);

    if (isList) {
        const Row = onPress ? TouchableOpacity : View;
        return (
            <Row
                {...(onPress
                    ? {
                          onPress: handlePress,
                          activeOpacity: 0.9,
                          accessibilityRole: "button" as const,
                      }
                    : {})}
                accessibilityLabel={`${deck.name}, ${wordCount} palabras, dificultad ${deck.difficulty}`}
                className="w-full h-24"
                style={styles.card}
            >
                <View className="flex-1 rounded-[24px] overflow-hidden bg-white border border-gray-100 flex-row items-center px-5">
                    <View className="w-14 h-14 rounded-2xl bg-primary/5 items-center justify-center mr-4 overflow-hidden">
                        {isImage ? (
                            <Image
                                source={{ uri: deck.icon }}
                                style={{ width: 56, height: 56 }}
                                resizeMode="cover"
                            />
                        ) : (
                            <Text style={{ fontSize: 30 }}>{deck.icon}</Text>
                        )}
                    </View>

                    <View className="flex-1 justify-center mr-2">
                        <Text className="font-black tracking-[2px] text-[10px] uppercase text-primary/60">
                            {wordCount} palabras
                        </Text>
                        <Text
                            className="font-black uppercase tracking-tight text-gray-900"
                            style={{ fontSize: 20 }}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {deck.name}
                        </Text>
                    </View>

                    <Badge label={deck.difficulty.toUpperCase()} variant="info" size="sm" />
                </View>
            </Row>
        );
    }

    return (
        <MotiView
            animate={{ scale: isSelected ? 1 : 0.95, opacity: isSelected ? 1 : 0.7 }}
            transition={{ type: "spring", damping: 20, stiffness: 150 }}
            className="w-full h-96"
        >
            <TouchableOpacity
                onPress={handlePress}
                activeOpacity={0.9}
                accessibilityRole="button"
                accessibilityState={{ selected: !!isSelected }}
                accessibilityLabel={`${deck.name}, ${wordCount} palabras, dificultad ${deck.difficulty}`}
                className="flex-1 rounded-[44px] overflow-hidden"
                // Android dibuja la sombra desde el contorno de la vista, que por
                // defecto es el rectángulo: sin fondo y sin radio acá, salía una
                // sombra cuadrada detrás de una tarjeta redondeada.
                style={[styles.card, { backgroundColor: "#FFFFFF", borderRadius: 44 }]}
            >
                <LinearGradient
                    colors={isSelected ? GRADIENTS.primary : (["#FFFFFF", "#F8FAFC"] as const)}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="flex-1 p-8 justify-between"
                >
                    <View className="flex-row justify-between items-start">
                        <View
                            className={`rounded-[24px] p-4 overflow-hidden ${
                                isSelected ? "bg-white/20" : "bg-primary/5"
                            }`}
                        >
                            {isImage ? (
                                <Image
                                    source={{ uri: deck.icon }}
                                    style={{ width: 60, height: 60, borderRadius: 12 }}
                                    resizeMode="cover"
                                />
                            ) : (
                                <Text style={{ fontSize: 56 }}>{deck.icon}</Text>
                            )}
                        </View>
                        <Badge
                            label={deck.difficulty.toUpperCase()}
                            variant={isSelected ? "primary" : "info"}
                            className={isSelected ? "bg-white/25 border-white/30" : ""}
                            textClassName={isSelected ? "text-white" : ""}
                        />
                    </View>

                    <View>
                        <View className="flex-row items-center mb-2">
                            {isSelected && (
                                <View className="mr-2">
                                    <Sparkles size={14} color="white" />
                                </View>
                            )}
                            <Text
                                className={`font-black tracking-[3px] text-[10px] uppercase ${
                                    isSelected ? "text-white/60" : "text-primary/60"
                                }`}
                            >
                                Mazo
                            </Text>
                        </View>
                        <Text
                            className={`text-4xl font-black mb-3 tracking-tighter ${
                                isSelected ? "text-white" : "text-gray-900"
                            }`}
                            numberOfLines={2}
                            adjustsFontSizeToFit
                        >
                            {deck.name}
                        </Text>
                        <View className="flex-row items-center bg-black/10 self-start px-4 py-2 rounded-full">
                            <Text
                                className={`font-bold text-xs ${isSelected ? "text-white" : "text-primary"}`}
                            >
                                {wordCount} palabras
                            </Text>
                        </View>
                    </View>
                </LinearGradient>
            </TouchableOpacity>
        </MotiView>
    );
};

const styles = StyleSheet.create({
    card: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
        elevation: 10,
    },
});
