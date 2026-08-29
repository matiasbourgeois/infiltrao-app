import { useMemo, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Image,
    Alert,
    Platform,
    KeyboardAvoidingView,
    Switch,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useDeckStore } from "../../store/useDeckStore";
import { router, useLocalSearchParams } from "expo-router";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ImageIcon from "lucide-react-native/icons/image";
import Plus from "lucide-react-native/icons/plus";
import Save from "lucide-react-native/icons/save";
import Sparkles from "lucide-react-native/icons/sparkles";
import Trash2 from "lucide-react-native/icons/trash-2";
import * as ImagePicker from "expo-image-picker";
import { Directory, File, Paths } from "expo-file-system";
import { COLORS } from "../../constants/theme";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { useHaptics } from "../../hooks/useHaptics";
import { LinearGradient } from "expo-linear-gradient";
import { Word } from "../../types/game";

const MIN_WORDS = 5;
const MAX_WORD_LENGTH = 18;

/**
 * Copia la imagen elegida al almacenamiento permanente.
 *
 * El selector devuelve una URI del directorio de caché, y esa ruta se guardaba
 * tal cual en AsyncStorage para siempre. El sistema vacía la caché cuando
 * quiere, así que tarde o temprano el mazo quedaba con un ícono roto y sin
 * manera de arreglarlo.
 */
function persistIcon(cacheUri: string): string {
    try {
        const dir = new Directory(Paths.document, "deck-icons");
        if (!dir.exists) dir.create({ intermediates: true });

        const extension = cacheUri.split(".").pop()?.split("?")[0] || "jpg";
        const target = new File(dir, `${Date.now()}.${extension}`);
        new File(cacheUri).copy(target);
        return target.uri;
    } catch {
        // Si la copia falla preferimos el ícono en caché a perder la elección:
        // se degrada, pero el usuario no pierde lo que hizo.
        return cacheUri;
    }
}

export default function CreateDeck() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const customDecks = useDeckStore((s) => s.customDecks);
    const addDeck = useDeckStore((s) => s.addDeck);
    const updateDeck = useDeckStore((s) => s.updateDeck);
    const haptics = useHaptics();
    const insets = useSafeAreaInsets();

    const editing = useMemo(() => customDecks.find((d) => d.id === id), [customDecks, id]);

    const [name, setName] = useState(editing?.name ?? "");
    const [icon, setIcon] = useState(editing?.icon ?? "✨");
    // A nivel mazo y no palabra por palabra: es una sola decisión y quien arma
    // un mazo de chistes internos sabe de entrada si va o no con chicos.
    const [familyFriendly, setFamilyFriendly] = useState(
        editing ? editing.words.every((word) => word.family) : true
    );
    // Cada palabra lleva una clave estable: con `key={index}`, borrar una del
    // medio hacía que el foco y el texto en composición migraran de fila.
    const [rows, setRows] = useState<{ key: string; text: string }[]>(() =>
        editing
            ? editing.words.map((word, i) => ({ key: `w${i}`, text: word.text }))
            : Array.from({ length: MIN_WORDS }, (_, i) => ({ key: `w${i}`, text: "" }))
    );

    const filled = rows.map((r) => r.text.trim()).filter(Boolean);
    const unique = new Set(filled.map((t) => t.toLowerCase()));
    const hasDupes = unique.size !== filled.length;
    const missing = Math.max(0, MIN_WORDS - unique.size);
    const canSave = name.trim().length > 0 && unique.size >= MIN_WORDS && !hasDupes;

    const pickImage = async () => {
        haptics.light();
        const result = await ImagePicker.launchImageLibraryAsync({
            // `MediaTypeOptions` está deprecado en esta versión.
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });
        if (!result.canceled && result.assets[0]) {
            setIcon(persistIcon(result.assets[0].uri));
        }
    };

    const handleSave = () => {
        if (!canSave) {
            haptics.error();
            return;
        }

        const words: Word[] = [...unique].map((text) => {
            const original = filled.find((t) => t.toLowerCase() === text) ?? text;
            return { text: original, family: familyFriendly };
        });

        if (editing) {
            updateDeck({ ...editing, name: name.trim(), icon, words });
        } else {
            addDeck({
                id: `custom-${Date.now()}`,
                name: name.trim(),
                icon,
                difficulty: "Medio",
                words,
                isCustom: true,
            });
        }

        haptics.success();
        if (router.canGoBack()) router.back();
        else router.replace("/decks");
    };

    const confirmDiscard = () => {
        const dirty = name.trim() !== (editing?.name ?? "") || filled.length > 0;
        if (!dirty) {
            router.back();
            return;
        }
        Alert.alert("Descartar cambios", "Vas a perder lo que escribiste.", [
            { text: "Seguir editando", style: "cancel" },
            {
                text: "Descartar",
                style: "destructive",
                onPress: () => (router.canGoBack() ? router.back() : router.replace("/decks")),
            },
        ]);
    };

    const isImage = icon.startsWith("file://") || icon.startsWith("http");

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#FDFCFE", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={insets.top}
                className="flex-1"
            >
                <SafeAreaView className="flex-1">
                    <View className="flex-1 px-8 pt-6">
                        <View className="flex-row items-center mb-8">
                            <TouchableOpacity
                                onPress={confirmDiscard}
                                accessibilityRole="button"
                                accessibilityLabel="Volver"
                                hitSlop={10}
                                style={{ width: 48, height: 48 }}
                                className="bg-white rounded-2xl items-center justify-center border border-gray-100"
                            >
                                <ChevronLeft size={24} color={COLORS.gray[900]} />
                            </TouchableOpacity>
                            <View className="ml-5">
                                <Text className="text-4xl font-black text-gray-900 tracking-tighter">
                                    {editing ? "Editar" : "Mazo nuevo"}
                                </Text>
                                <Text className="text-primary font-bold text-[11px] uppercase tracking-[4px]">
                                    {editing ? "Tu mazo" : "Diseñá tu mazo"}
                                </Text>
                            </View>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            className="flex-1"
                            contentContainerStyle={{ paddingBottom: 32 }}
                            keyboardShouldPersistTaps="handled"
                        >
                            <View className="bg-gray-50 p-7 rounded-[40px] border border-gray-100 mb-7">
                                <View className="flex-row items-center mb-7">
                                    <TouchableOpacity
                                        onPress={pickImage}
                                        accessibilityRole="button"
                                        accessibilityLabel="Elegir una imagen para el mazo"
                                        className="w-24 h-24 bg-white rounded-3xl items-center justify-center border border-gray-100 mr-5 overflow-hidden"
                                    >
                                        {isImage ? (
                                            <Image
                                                source={{ uri: icon }}
                                                className="w-full h-full"
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <Text className="text-4xl">{icon}</Text>
                                        )}
                                        <View className="absolute bottom-1 right-1 bg-primary rounded-full p-1.5 border-2 border-white">
                                            <ImageIcon size={12} color="white" />
                                        </View>
                                    </TouchableOpacity>
                                    <View className="flex-1">
                                        <Text className="text-gray-400 font-black text-[10px] uppercase tracking-widest mb-2">
                                            Nombre del mazo
                                        </Text>
                                        <TextInput
                                            className="text-2xl font-black text-gray-900 border-b-2 border-primary/20 pb-2"
                                            placeholder="Ej: Cosas del grupo"
                                            placeholderTextColor="#94A3B8"
                                            value={name}
                                            onChangeText={setName}
                                            maxLength={24}
                                            accessibilityLabel="Nombre del mazo"
                                        />
                                    </View>
                                </View>

                                <View className="bg-white p-5 rounded-[28px] border border-gray-100">
                                    <View className="flex-row items-center mb-2">
                                        <Sparkles size={14} color={COLORS.primary.DEFAULT} />
                                        <Text className="text-gray-900 font-black text-xs uppercase tracking-widest ml-2">
                                            Consejo
                                        </Text>
                                    </View>
                                    <Text className="text-gray-500 font-medium text-xs leading-5">
                                        Usá palabras concretas y que no se parezcan entre sí. Si dos palabras del
                                        mazo se explican con la misma pista, el Infiltrao zafa sin saber nada.
                                    </Text>
                                </View>
                            </View>

                            <View className="bg-gray-50 rounded-[28px] border border-gray-100 px-6 py-5 mb-7 flex-row items-center justify-between">
                                <View className="flex-1 mr-4">
                                    <Text className="text-gray-900 font-black text-base">Apto para chicos</Text>
                                    <Text className="text-gray-500 font-medium text-xs leading-5 mt-0.5">
                                        Si lo apagás, el mazo no sale cuando el Modo Familiar está activado.
                                    </Text>
                                </View>
                                <Switch
                                    trackColor={{ false: "#E2E8F0", true: COLORS.primary.DEFAULT }}
                                    thumbColor="#FFFFFF"
                                    value={familyFriendly}
                                    onValueChange={setFamilyFriendly}
                                    accessibilityLabel="Apto para chicos"
                                />
                            </View>

                            <View className="mb-5 px-1 flex-row justify-between items-center">
                                <Text className="text-gray-400 font-black text-xs uppercase tracking-[4px]">
                                    Palabras
                                </Text>
                                <Badge label={`${unique.size} listas`} variant="primary" size="sm" />
                            </View>

                            {rows.map((row, index) => {
                                const trimmed = row.text.trim().toLowerCase();
                                const isDupe =
                                    trimmed !== "" &&
                                    rows.some((o, i) => i < index && o.text.trim().toLowerCase() === trimmed);
                                return (
                                    <View
                                        key={row.key}
                                        className={`flex-row items-center mb-3 bg-white border rounded-[26px] p-2 pr-3 ${
                                            isDupe ? "border-red-300" : "border-gray-100"
                                        }`}
                                    >
                                        <View className="w-11 h-11 bg-gray-50 rounded-2xl items-center justify-center mr-3">
                                            <Text className="text-gray-400 font-black">{index + 1}</Text>
                                        </View>
                                        <TextInput
                                            className="flex-1 text-lg font-bold text-gray-900 py-2"
                                            placeholder="Escribí una palabra…"
                                            placeholderTextColor="#94A3B8"
                                            value={row.text}
                                            onChangeText={(text) =>
                                                setRows((prev) =>
                                                    prev.map((r) => (r.key === row.key ? { ...r, text } : r))
                                                )
                                            }
                                            maxLength={MAX_WORD_LENGTH}
                                            accessibilityLabel={`Palabra ${index + 1}`}
                                        />
                                        {rows.length > MIN_WORDS && (
                                            <TouchableOpacity
                                                onPress={() => {
                                                    haptics.medium();
                                                    setRows((prev) => prev.filter((r) => r.key !== row.key));
                                                }}
                                                accessibilityRole="button"
                                                accessibilityLabel={`Borrar palabra ${index + 1}`}
                                                hitSlop={10}
                                                style={{ width: 40, height: 40 }}
                                                className="bg-red-50 rounded-xl items-center justify-center"
                                            >
                                                <Trash2 size={16} color="#EF4444" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })}

                            {hasDupes && (
                                <Text className="text-red-500 font-bold text-xs leading-5 mb-3 px-2">
                                    Hay palabras repetidas. Sacá las repetidas.
                                </Text>
                            )}

                            <TouchableOpacity
                                onPress={() => {
                                    haptics.light();
                                    setRows((prev) => [...prev, { key: `w${Date.now()}-${prev.length}`, text: "" }]);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Agregar palabra"
                                className="flex-row items-center justify-center py-5 mt-2 border-2 border-dashed border-gray-200 rounded-[28px] bg-gray-50/50"
                            >
                                <Plus size={18} color={COLORS.gray[400]} />
                                <Text className="text-gray-400 font-black uppercase tracking-widest text-xs ml-2">
                                    Agregar palabra
                                </Text>
                            </TouchableOpacity>
                        </ScrollView>

                        <View className="pb-10 pt-4">
                            <Button
                                label={
                                    missing > 0
                                        ? `AGREGÁ ${missing} ${missing === 1 ? "PALABRA" : "PALABRAS"} MÁS`
                                        : editing
                                          ? "GUARDAR CAMBIOS"
                                          : "GUARDAR MAZO"
                                }
                                size="xl"
                                onPress={handleSave}
                                disabled={!canSave}
                                icon={canSave ? <Save size={22} color="white" /> : undefined}
                                className="h-20"
                            />
                        </View>
                    </View>
                </SafeAreaView>
            </KeyboardAvoidingView>
        </View>
    );
}
