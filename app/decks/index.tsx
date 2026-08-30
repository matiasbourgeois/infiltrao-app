import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import Pencil from "lucide-react-native/icons/pencil";
import Plus from "lucide-react-native/icons/plus";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useDeckStore } from "../../store/useDeckStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { INITIAL_DECKS, deckWordCount } from "../../data/decks";
import { Deck } from "../../types/game";
import { Screen, Header, IconButton } from "../../ui/Screen";
import { Text } from "../../ui/Text";
import { Button } from "../../ui/Button";
import { Surface } from "../../ui/Surface";
import { useDialog } from "../../ui/Dialog";
import { colors, motion, radius, space } from "../../theme/tokens";
import { useHaptics } from "../../hooks/useHaptics";

export default function DecksManager() {
    const customDecks = useDeckStore((s) => s.customDecks);
    const deleteDeck = useDeckStore((s) => s.deleteDeck);
    const familyMode = useSettingsStore((s) => s.familyMode);
    const haptics = useHaptics();
    const dialog = useDialog();

    const confirmDelete = (deck: Deck) =>
        dialog.confirm({
            title: "¿Borrar el mazo?",
            message: `Se va a borrar "${deck.name}" y sus palabras. No se puede deshacer.`,
            confirmLabel: "Borrar",
            onConfirm: () => {
                deleteDeck(deck.id);
                haptics.success();
            },
        });

    return (
        <Screen>
            <Header
                title="Mazos"
                eyebrow="Biblioteca"
                onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                right={
                    <IconButton
                        label="Crear un mazo nuevo"
                        onPress={() => router.push("/decks/create")}
                        icon={<Plus size={21} color={colors.accentBright} />}
                    />
                }
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <Text variant="label" tone="faint" style={styles.sectionTitle}>
                    Tus mazos
                </Text>

                {customDecks.length === 0 ? (
                    <Animated.View entering={FadeInDown.duration(motion.base)}>
                        <Surface level="outlined">
                            <Text variant="small" tone="muted" center>
                                Todavía no creaste ninguno. Podés armar uno con los chistes internos del grupo — suele
                                ser el mazo que más se juega.
                            </Text>
                        </Surface>
                        {/* El botón va afuera: Surface recorta, y el resplandor
                            se dibuja por fuera de la vista. */}
                        <View style={styles.emptyAction}>
                            <Button
                                label="Crear mi primer mazo"
                                size="md"
                                onPress={() => router.push("/decks/create")}
                            />
                        </View>
                    </Animated.View>
                ) : (
                    customDecks.map((deck, i) => (
                        <Animated.View key={deck.id} entering={FadeInDown.delay(i * 50).duration(motion.base)}>
                            <CustomRow
                                deck={deck}
                                count={deckWordCount(deck, customDecks, familyMode)}
                                onEdit={() => {
                                    haptics.light();
                                    router.push({ pathname: "/decks/create", params: { id: deck.id } });
                                }}
                                onDelete={() => confirmDelete(deck)}
                            />
                        </Animated.View>
                    ))
                )}

                <Text variant="label" tone="faint" style={[styles.sectionTitle, styles.sectionSpacer]}>
                    Mazos incluidos
                </Text>

                {INITIAL_DECKS.filter((d) => d.words.length > 0).map((deck, i) => (
                    <Animated.View key={deck.id} entering={FadeInDown.delay(i * 30).duration(motion.base)}>
                        <View style={styles.builtIn}>
                            <View style={styles.icon}>
                                <Text style={styles.emoji}>{deck.icon}</Text>
                            </View>
                            <View style={styles.info}>
                                <Text variant="bodyStrong" numberOfLines={1}>
                                    {deck.name}
                                </Text>
                                <Text variant="small" tone="faint">
                                    {deckWordCount(deck, customDecks, familyMode)} palabras · {deck.difficulty}
                                </Text>
                            </View>
                        </View>
                    </Animated.View>
                ))}
            </ScrollView>
        </Screen>
    );
}

/**
 * Fila de mazo propio, con editar y borrar.
 *
 * Antes esta pantalla renderizaba cada mazo con un handler vacío: no hacía
 * absolutamente nada, aunque el store ya tenía updateDeck y deleteDeck escritos
 * y sin usar. Un mazo creado con un typo te lo quedabas para siempre.
 */
function CustomRow({
    deck,
    count,
    onEdit,
    onDelete,
}: {
    deck: Deck;
    count: number;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const isImage = deck.icon.startsWith("file://") || deck.icon.startsWith("http");

    return (
        <View style={styles.customRow}>
            <View style={styles.icon}>
                {isImage ? (
                    <Image source={{ uri: deck.icon }} style={styles.iconImage} resizeMode="cover" />
                ) : (
                    <Text style={styles.emoji}>{deck.icon}</Text>
                )}
            </View>

            <View style={styles.info}>
                <Text variant="bodyStrong" numberOfLines={1}>
                    {deck.name}
                </Text>
                <Text variant="small" tone="faint">
                    {count} palabras
                </Text>
            </View>

            <Pressable
                onPress={onEdit}
                accessibilityRole="button"
                accessibilityLabel={`Editar ${deck.name}`}
                hitSlop={8}
                style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
            >
                <Pencil size={17} color={colors.textMuted} />
            </Pressable>

            <Pressable
                onPress={onDelete}
                accessibilityRole="button"
                accessibilityLabel={`Borrar ${deck.name}`}
                hitSlop={8}
                style={({ pressed }) => [styles.action, styles.actionDanger, pressed && styles.actionPressed]}
            >
                <Trash2 size={17} color={colors.danger} />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingBottom: space.xxl },
    sectionTitle: { marginBottom: space.md, marginLeft: space.xs },
    sectionSpacer: { marginTop: space.xxl },
    emptyAction: { marginTop: space.lg },

    customRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        padding: space.md,
        marginBottom: space.sm,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
    },
    builtIn: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        padding: space.md,
        marginBottom: space.sm,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
    },
    icon: {
        width: 46,
        height: 46,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceStrong,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    iconImage: { width: 46, height: 46 },
    emoji: { fontSize: 24, lineHeight: 32 },
    info: { flex: 1 },
    action: {
        width: 42,
        height: 42,
        borderRadius: radius.sm,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surfaceStrong,
    },
    actionDanger: { backgroundColor: colors.dangerSoft },
    actionPressed: { opacity: 0.6 },
});
