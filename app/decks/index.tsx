import { View, Text, ScrollView, TouchableOpacity, Alert, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDeckStore } from "../../store/useDeckStore";
import { DeckCard } from "../../components/DeckCard";
import { router } from "expo-router";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Layers from "lucide-react-native/icons/layers";
import Pencil from "lucide-react-native/icons/pencil";
import Trash2 from "lucide-react-native/icons/trash-2";
import { COLORS } from "../../constants/theme";
import { LinearGradient } from "expo-linear-gradient";
import { useHaptics } from "../../hooks/useHaptics";
import { INITIAL_DECKS } from "../../data/decks";
import { Deck } from "../../types/game";

export default function DecksManager() {
    const customDecks = useDeckStore((s) => s.customDecks);
    const deleteDeck = useDeckStore((s) => s.deleteDeck);
    const haptics = useHaptics();

    const confirmDelete = (deck: Deck) => {
        haptics.warning();
        Alert.alert("Borrar mazo", `Se va a borrar "${deck.name}" y sus palabras. No se puede deshacer.`, [
            { text: "Cancelar", style: "cancel" },
            {
                text: "Borrar",
                style: "destructive",
                onPress: () => {
                    deleteDeck(deck.id);
                    haptics.success();
                },
            },
        ]);
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#F5F3FF", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <View className="flex-1">
                    <View className="px-8 pt-6 flex-row items-center mb-7">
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
                            <Text className="text-4xl font-black text-gray-900 tracking-tighter">Mazos</Text>
                            <Text className="text-primary font-bold text-[11px] uppercase tracking-[4px]">
                                Biblioteca
                            </Text>
                        </View>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        className="flex-1 px-8"
                        contentContainerStyle={{ paddingBottom: 40 }}
                    >
                        <SectionTitle title="Tus mazos" />
                        {customDecks.length === 0 ? (
                            <View className="bg-gray-50 border border-gray-100 rounded-[28px] p-7 mb-4">
                                <Text className="text-gray-400 font-medium text-sm leading-6 text-center">
                                    Todavía no creaste ninguno. Podés armar uno con las palabras internas del
                                    grupo — suele ser el mazo que más se juega.
                                </Text>
                            </View>
                        ) : (
                            customDecks.map((deck) => (
                                <CustomDeckRow
                                    key={deck.id}
                                    deck={deck}
                                    onEdit={() => {
                                        haptics.light();
                                        router.push({ pathname: "/decks/create", params: { id: deck.id } });
                                    }}
                                    onDelete={() => confirmDelete(deck)}
                                />
                            ))
                        )}

                        <View className="w-full mb-8 mt-1">
                            <DeckCard
                                deck={null}
                                isPlaceholder
                                onPress={() => router.push("/decks/create")}
                                variant="list"
                            />
                        </View>

                        <SectionTitle title="Mazos incluidos" />
                        {INITIAL_DECKS.filter((d) => d.words.length > 0).map((deck) => (
                            <View key={deck.id} className="w-full mb-3">
                                <DeckCard deck={deck} isSelected={false} onPress={() => {}} variant="list" />
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </SafeAreaView>
        </View>
    );
}

function SectionTitle({ title }: { title: string }) {
    return (
        <View className="flex-row items-center mb-4 mt-2">
            <View className="w-9 h-9 bg-primary/10 rounded-xl items-center justify-center mr-3">
                <Layers size={16} color={COLORS.primary.DEFAULT} />
            </View>
            <Text className="text-xl font-black text-gray-900 tracking-tight">{title}</Text>
        </View>
    );
}

/**
 * Fila de mazo propio, con editar y borrar.
 *
 * Antes esta pantalla renderizaba cada mazo con `onPress={() => {}}`: no hacía
 * absolutamente nada, aunque el store ya tenía `updateDeck` y `deleteDeck`
 * escritos y sin usar. Un mazo creado con un typo te lo quedabas para siempre.
 */
function CustomDeckRow({
    deck,
    onEdit,
    onDelete,
}: {
    deck: Deck;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const isImage = deck.icon.startsWith("file://") || deck.icon.startsWith("http");

    return (
        <View className="flex-row items-center bg-white border border-gray-100 rounded-[24px] p-4 mb-3">
            <View className="w-14 h-14 rounded-2xl bg-primary/5 items-center justify-center mr-4 overflow-hidden">
                {isImage ? (
                    <Image source={{ uri: deck.icon }} style={{ width: 56, height: 56 }} resizeMode="cover" />
                ) : (
                    <Text style={{ fontSize: 30 }}>{deck.icon}</Text>
                )}
            </View>

            <View className="flex-1 mr-2">
                <Text className="font-black text-gray-900 text-lg" numberOfLines={1}>
                    {deck.name}
                </Text>
                <Text className="text-gray-400 font-bold text-[11px] uppercase tracking-wider mt-0.5">
                    {deck.words.length} palabras
                </Text>
            </View>

            <TouchableOpacity
                onPress={onEdit}
                accessibilityRole="button"
                accessibilityLabel={`Editar ${deck.name}`}
                hitSlop={8}
                style={{ width: 44, height: 44 }}
                className="bg-gray-50 rounded-xl items-center justify-center mr-2"
            >
                <Pencil size={18} color={COLORS.gray[600]} />
            </TouchableOpacity>

            <TouchableOpacity
                onPress={onDelete}
                accessibilityRole="button"
                accessibilityLabel={`Borrar ${deck.name}`}
                hitSlop={8}
                style={{ width: 44, height: 44 }}
                className="bg-red-50 rounded-xl items-center justify-center"
            >
                <Trash2 size={18} color="#EF4444" />
            </TouchableOpacity>
        </View>
    );
}
