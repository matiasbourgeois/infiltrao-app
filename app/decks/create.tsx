import { useMemo, useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Directory, File, Paths } from "expo-file-system";
import Animated, { FadeInDown } from "react-native-reanimated";
import ImageIcon from "lucide-react-native/icons/image";
import Plus from "lucide-react-native/icons/plus";
import Trash2 from "lucide-react-native/icons/trash-2";
import Sparkles from "lucide-react-native/icons/sparkles";
import { useDeckStore } from "../../store/useDeckStore";
import { Screen, Header } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Surface } from "../../ui/Surface";
import { Field, Toggle } from "../../ui/Field";
import { useDialog } from "../../ui/Dialog";
import { colors, motion, radius, space } from "../../theme/tokens";
import { useHaptics } from "../../hooks/useHaptics";
import { useKeyboardAwareScroll } from "../../hooks/useKeyboardAwareScroll";
import { Word } from "../../types/game";

const MIN_WORDS = 5;
const MAX_WORD_LENGTH = 18;

/**
 * Copia la imagen elegida al almacenamiento permanente.
 *
 * El selector devuelve una URI del directorio de caché, y esa ruta se guardaba
 * tal cual en el almacenamiento para siempre. El sistema vacía la caché cuando
 * quiere, así que tarde o temprano el mazo quedaba con un ícono roto.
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
        // Si la copia falla preferimos el ícono en caché a perder la elección.
        return cacheUri;
    }
}

export default function CreateDeck() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const customDecks = useDeckStore((s) => s.customDecks);
    const addDeck = useDeckStore((s) => s.addDeck);
    const updateDeck = useDeckStore((s) => s.updateDeck);
    const haptics = useHaptics();
    const dialog = useDialog();
    const insets = useSafeAreaInsets();
    const { scrollRef, registerField, onFieldFocus, onScroll, keyboardPadding } = useKeyboardAwareScroll();

    const editing = useMemo(() => customDecks.find((d) => d.id === id), [customDecks, id]);

    const [name, setName] = useState(editing?.name ?? "");
    const [icon, setIcon] = useState(editing?.icon ?? "✨");
    // A nivel mazo y no palabra por palabra: es una sola decisión y quien arma
    // un mazo de chistes internos sabe de entrada si va o no con chicos.
    const [familyFriendly, setFamilyFriendly] = useState(
        editing ? editing.words.every((w) => w.family) : true
    );
    // Cada palabra lleva una clave estable: con la posición como clave, borrar
    // una del medio hacía que el foco migrara de fila.
    const [rows, setRows] = useState<{ key: string; text: string }[]>(() =>
        editing
            ? editing.words.map((w, i) => ({ key: `w${i}`, text: w.text }))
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
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });
        if (!result.canceled && result.assets[0]) setIcon(persistIcon(result.assets[0].uri));
    };

    const save = () => {
        if (!canSave) {
            haptics.error();
            return;
        }

        const words: Word[] = [...unique].map((lower) => ({
            text: filled.find((t) => t.toLowerCase() === lower) ?? lower,
            family: familyFriendly,
        }));

        if (editing) updateDeck({ ...editing, name: name.trim(), icon, words });
        else
            addDeck({
                id: `custom-${Date.now()}`,
                name: name.trim(),
                icon,
                difficulty: "Medio",
                words,
                isCustom: true,
            });

        haptics.success();
        if (router.canGoBack()) router.back();
        else router.replace("/decks");
    };

    const leave = () => (router.canGoBack() ? router.back() : router.replace("/decks"));

    const discard = () => {
        const dirty = name.trim() !== (editing?.name ?? "") || filled.length > 0;
        if (!dirty) {
            leave();
            return;
        }
        dialog.confirm({
            title: "¿Descartar cambios?",
            message: "Vas a perder lo que escribiste.",
            confirmLabel: "Descartar",
            cancelLabel: "Seguir editando",
            onConfirm: leave,
        });
    };

    const isImage = icon.startsWith("file://") || icon.startsWith("http");

    return (
        <Screen>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={insets.top}
                style={styles.flex}
            >
                <Header
                    title={editing ? "Editar" : "Mazo nuevo"}
                    eyebrow={editing ? "Tu mazo" : "Diseñá tu mazo"}
                    onBack={discard}
                />

                <ScrollView
                    ref={scrollRef}
                    showsVerticalScrollIndicator={false}
                    // El relleno de abajo crece con el teclado: sin eso, el
                    // último campo no tiene a dónde desplazarse.
                    contentContainerStyle={[styles.scroll, { paddingBottom: space.xxl + keyboardPadding }]}
                    keyboardShouldPersistTaps="handled"
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                >
                    <Animated.View entering={FadeInDown.duration(motion.base)}>
                        <Surface>
                            <View style={styles.identity}>
                                <Pressable
                                    onPress={pickImage}
                                    accessibilityRole="button"
                                    accessibilityLabel="Elegir una imagen para el mazo"
                                    style={({ pressed }) => [styles.iconWell, pressed && styles.iconWellPressed]}
                                >
                                    {isImage ? (
                                        <Image source={{ uri: icon }} style={styles.iconImage} resizeMode="cover" />
                                    ) : (
                                        <Text style={styles.emoji}>{icon}</Text>
                                    )}
                                    <View style={styles.iconBadge}>
                                        <ImageIcon size={12} color={colors.textOnAccent} />
                                    </View>
                                </Pressable>

                                <View style={styles.nameBlock}>
                                    <Text variant="label" tone="faint">
                                        Nombre del mazo
                                    </Text>
                                    <Field
                                        value={name}
                                        onChangeText={setName}
                                        placeholder="Ej: Cosas del grupo"
                                        maxLength={24}
                                        accessibilityLabel="Nombre del mazo"
                                        containerStyle={styles.nameField}
                                    />
                                </View>
                            </View>

                            <View style={styles.tip}>
                                <Sparkles size={14} color={colors.accentBright} />
                                <Text variant="small" tone="muted" style={styles.tipText}>
                                    Usá palabras concretas y que no se parezcan entre sí. Si dos palabras del mazo se
                                    explican con la misma pista, el Infiltrao zafa sin saber nada.
                                </Text>
                            </View>
                        </Surface>
                    </Animated.View>

                    <Animated.View entering={FadeInDown.delay(60).duration(motion.base)} style={styles.familyBlock}>
                        <Surface>
                            <View style={styles.familyRow}>
                                <View style={styles.familyText}>
                                    <Text variant="bodyStrong">Apto para chicos</Text>
                                    <Text variant="small" tone="muted" style={styles.familyHint}>
                                        Si lo apagás, sus palabras no salen con el Modo Familiar activado.
                                    </Text>
                                </View>
                                <Toggle
                                    value={familyFriendly}
                                    onChange={() => setFamilyFriendly((v) => !v)}
                                    label="Apto para chicos"
                                />
                            </View>
                        </Surface>
                    </Animated.View>

                    <View style={styles.wordsHead}>
                        <Text variant="label" tone="faint">
                            Palabras
                        </Text>
                        <View style={styles.counter}>
                            <Text variant="label" tone={unique.size >= MIN_WORDS ? "accent" : "faint"}>
                                {unique.size} listas
                            </Text>
                        </View>
                    </View>

                    {rows.map((row, i) => {
                        const trimmed = row.text.trim().toLowerCase();
                        const isDupe =
                            trimmed !== "" && rows.some((o, j) => j < i && o.text.trim().toLowerCase() === trimmed);
                        return (
                            <Field
                                key={row.key}
                                badge={String(i + 1)}
                                containerRef={registerField(row.key)}
                                onFocus={onFieldFocus(row.key)}
                                value={row.text}
                                onChangeText={(text) =>
                                    setRows((prev) => prev.map((r) => (r.key === row.key ? { ...r, text } : r)))
                                }
                                placeholder="Escribí una palabra…"
                                maxLength={MAX_WORD_LENGTH}
                                invalid={isDupe}
                                accessibilityLabel={`Palabra ${i + 1}`}
                                containerStyle={styles.wordField}
                                trailing={
                                    rows.length > MIN_WORDS ? (
                                        <Pressable
                                            onPress={() => {
                                                haptics.medium();
                                                setRows((prev) => prev.filter((r) => r.key !== row.key));
                                            }}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Borrar palabra ${i + 1}`}
                                            hitSlop={10}
                                            style={styles.removeWord}
                                        >
                                            <Trash2 size={15} color={colors.danger} />
                                        </Pressable>
                                    ) : undefined
                                }
                            />
                        );
                    })}

                    {hasDupes && (
                        <Text variant="small" tone="danger" style={styles.dupes}>
                            Hay palabras repetidas. Sacá las de más.
                        </Text>
                    )}

                    <Button
                        label="Agregar palabra"
                        variant="glass"
                        size="md"
                        icon={<Plus size={16} color={colors.text} />}
                        onPress={() => {
                            haptics.light();
                            setRows((prev) => [...prev, { key: `w${Date.now()}-${prev.length}`, text: "" }]);
                        }}
                        style={styles.addWord}
                    />
                </ScrollView>

                <View style={styles.footer}>
                    <Button
                        label={
                            missing > 0
                                ? `Agregá ${missing} ${missing === 1 ? "palabra" : "palabras"} más`
                                : editing
                                  ? "Guardar cambios"
                                  : "Guardar mazo"
                        }
                        onPress={save}
                        disabled={!canSave}
                    />
                </View>
            </KeyboardAvoidingView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    scroll: { paddingBottom: space.xxl },

    identity: { flexDirection: "row", gap: space.lg },
    iconWell: {
        width: 84,
        height: 84,
        borderRadius: radius.lg,
        backgroundColor: colors.surfaceStrong,
        alignItems: "center",
        justifyContent: "center",
        overflow: "visible",
    },
    iconWellPressed: { opacity: 0.7 },
    iconImage: { width: 84, height: 84, borderRadius: radius.lg },
    emoji: { fontSize: 38, lineHeight: 48 },
    iconBadge: {
        position: "absolute",
        bottom: -4,
        right: -4,
        width: 26,
        height: 26,
        borderRadius: radius.pill,
        backgroundColor: colors.accentBright,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: colors.bgRaised,
    },
    nameBlock: { flex: 1, gap: space.sm },
    nameField: { backgroundColor: "transparent" },

    tip: { flexDirection: "row", gap: space.sm, marginTop: space.xl },
    tipText: { flex: 1 },

    familyBlock: { marginTop: space.lg },
    familyRow: { flexDirection: "row", alignItems: "center", gap: space.lg },
    familyText: { flex: 1 },
    familyHint: { marginTop: 2 },

    wordsHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: space.xxl,
        marginBottom: space.md,
        paddingHorizontal: space.xs,
    },
    counter: {
        paddingHorizontal: space.md,
        paddingVertical: space.xs,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceStrong,
    },
    wordField: { marginBottom: space.sm },
    removeWord: {
        width: 34,
        height: 34,
        borderRadius: radius.sm,
        backgroundColor: colors.dangerSoft,
        alignItems: "center",
        justifyContent: "center",
    },
    dupes: { marginBottom: space.sm, marginLeft: space.xs },
    addWord: { marginTop: space.sm },

    footer: { paddingTop: space.md, paddingBottom: space.xl },
});
