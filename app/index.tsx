import { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import BookOpen from "lucide-react-native/icons/book-open";
import Play from "lucide-react-native/icons/play";
import Settings from "lucide-react-native/icons/settings";
import Layers from "lucide-react-native/icons/layers";
import { useDeckStore } from "../store/useDeckStore";
import { useGameStore } from "../store/useGameStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { INITIAL_DECKS, deckWordCount } from "../data/decks";
import { Deck } from "../types/game";
import { Screen, IconButton } from "../ui/Screen";
import { Text } from "../ui/Text";
import { Button } from "../ui/Button";
import { DeckCard, NewDeckCard } from "../ui/DeckCard";
import { colors, motion, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

export default function Home() {
    const customDecks = useDeckStore((s) => s.customDecks);
    const familyMode = useSettingsStore((s) => s.familyMode);
    const hasSeenIntro = useSettingsStore((s) => s.hasSeenIntro);
    const setDeck = useGameStore((s) => s.setDeck);
    const haptics = useHaptics();

    const { width, height } = useWindowDimensions();
    // Tope de ancho para que en tablet la tarjeta no mida media pantalla.
    const cardWidth = Math.min(width - space.xl * 3, 380);
    const cardHeight = Math.min(height * 0.46, 430);
    const gutter = (width - cardWidth) / 2;

    const decks = useMemo(() => [...INITIAL_DECKS, ...customDecks], [customDecks]);
    const [selectedId, setSelectedId] = useState<string | null>(decks[0]?.id ?? null);

    // Si el mazo elegido se borró desde la biblioteca, el botón de jugar
    // quedaba habilitado y no hacía nada.
    useEffect(() => {
        if (!decks.some((d) => d.id === selectedId)) setSelectedId(decks[0]?.id ?? null);
    }, [decks, selectedId]);

    const start = () => {
        const deck = decks.find((d) => d.id === selectedId);
        if (!deck) return;
        setDeck(deck);
        haptics.success();
        router.push("/game/setup");
    };

    const renderItem = ({ item }: { item: Deck | null }) => (
        <View style={{ width: cardWidth, marginRight: space.lg }}>
            {item ? (
                <DeckCard
                    deck={item}
                    wordCount={deckWordCount(item, customDecks, familyMode)}
                    selected={selectedId === item.id}
                    onPress={() => setSelectedId(item.id)}
                    width={cardWidth}
                    height={cardHeight}
                />
            ) : (
                <NewDeckCard onPress={() => router.push("/decks/create")} width={cardWidth} height={cardHeight} />
            )}
        </View>
    );

    return (
        <Screen bleed>
            <Animated.View entering={FadeInDown.duration(motion.base)} style={styles.header}>
                <View style={styles.brand}>
                    <Text variant="title" style={styles.wordmark}>
                        INFILTRAO
                    </Text>
                    <Text variant="label" tone="accent">
                        Encontrá al impostor
                    </Text>
                </View>
                <View style={styles.headerActions}>
                    <IconButton
                        label="Cómo se juega"
                        onPress={() => router.push("/rules")}
                        icon={<BookOpen size={21} color={colors.text} />}
                    />
                    <IconButton
                        label="Ajustes"
                        onPress={() => router.push("/settings")}
                        icon={<Settings size={21} color={colors.text} />}
                    />
                </View>
            </Animated.View>

            <Animated.View entering={FadeIn.delay(120).duration(motion.slow)} style={styles.hero}>
                <Text variant="display" style={styles.heroLine}>
                    Desconfiá de
                </Text>
                <Text variant="display" tone="accent" style={styles.heroLine}>
                    tus amigos.
                </Text>
                {!hasSeenIntro && (
                    <Button
                        label="¿Primera vez? Leé las reglas"
                        variant="quiet"
                        size="md"
                        icon={<BookOpen size={15} color={colors.textMuted} />}
                        onPress={() => router.push("/rules")}
                        style={styles.introLink}
                    />
                )}
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(180).duration(motion.slow)} style={styles.carousel}>
                <FlatList
                    horizontal
                    data={[...decks, null]}
                    keyExtractor={(item, i) => item?.id ?? `new-${i}`}
                    renderItem={renderItem}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: gutter }}
                    snapToInterval={cardWidth + space.lg}
                    decelerationRate="fast"
                    initialNumToRender={2}
                    windowSize={5}
                    removeClippedSubviews
                />
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(240).duration(motion.slow)} style={styles.footer}>
                <Button
                    label="Jugar"
                    onPress={start}
                    disabled={!selectedId}
                    icon={<Play size={19} color={colors.textOnAccent} fill={colors.textOnAccent} />}
                />
                <Button
                    label="Mis mazos"
                    variant="quiet"
                    size="md"
                    icon={<Layers size={15} color={colors.textMuted} />}
                    onPress={() => router.push("/decks")}
                    style={styles.decksLink}
                />
            </Animated.View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: space.xl,
        paddingTop: space.lg,
    },
    brand: { flex: 1 },
    wordmark: { letterSpacing: -0.5 },
    headerActions: { flexDirection: "row", gap: space.sm },
    hero: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.lg },
    heroLine: { fontSize: 40, lineHeight: 43 },
    introLink: { alignSelf: "flex-start", marginTop: space.md, paddingHorizontal: 0 },
    carousel: { flex: 1, justifyContent: "center" },
    footer: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xs },
    decksLink: { alignSelf: "center", borderRadius: radius.pill },
});
