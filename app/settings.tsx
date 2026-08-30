import { Linking, ScrollView, Share, StyleSheet } from "react-native";
import { router } from "expo-router";
import Constants from "expo-constants";
import Animated, { FadeInDown } from "react-native-reanimated";
import BookOpen from "lucide-react-native/icons/book-open";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import Share2 from "lucide-react-native/icons/share-2";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import Zap from "lucide-react-native/icons/zap";
import Trophy from "lucide-react-native/icons/trophy";
import { useSettingsStore } from "../store/useSettingsStore";
import { useDeckStore } from "../store/useDeckStore";
import { useGameStore } from "../store/useGameStore";
import { Screen, Header } from "../ui/Screen";
import { Text } from "../ui/Text";
import { Surface } from "../ui/Surface";
import { Divider, Row, Toggle } from "../ui/Field";
import { useDialog } from "../ui/Dialog";
import { colors, motion, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

const SHARE_URL = "https://github.com/matiasbourgeois/infiltrao-app";

export default function Settings() {
    const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
    const familyMode = useSettingsStore((s) => s.familyMode);
    const toggleHaptics = useSettingsStore((s) => s.toggleHaptics);
    const toggleFamilyMode = useSettingsStore((s) => s.toggleFamilyMode);

    const forgetUsedWords = useDeckStore((s) => s.forgetUsedWords);
    const resetSession = useGameStore((s) => s.resetSession);
    const gamesPlayed = useGameStore((s) => s.gamesPlayed);

    const haptics = useHaptics();
    const dialog = useDialog();
    const version = Constants.expoConfig?.version ?? "1.0.0";

    const share = async () => {
        haptics.light();
        try {
            await Share.share({ message: `Jugá al Infiltrao, el juego del pueblo. ${SHARE_URL}` });
        } catch {
            // El usuario canceló el share sheet.
        }
    };

    return (
        <Screen>
            <Header
                title="Ajustes"
                onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <Group title="Juego" delay={0}>
                    <Row
                        icon={<ShieldCheck size={19} color={colors.accentBright} />}
                        title="Modo Familiar"
                        subtitle="Saca del sorteo lo que no va con chicos en la mesa"
                        trailing={<Toggle value={familyMode} onChange={toggleFamilyMode} label="Modo Familiar" />}
                    />
                    <Divider />
                    <Row
                        icon={<Zap size={19} color={colors.accentBright} />}
                        title="Vibración"
                        subtitle="Respuesta táctil al tocar"
                        trailing={<Toggle value={hapticsEnabled} onChange={toggleHaptics} label="Vibración" />}
                    />
                </Group>

                <Group title="Partidas" delay={80}>
                    <Row
                        icon={<RotateCcw size={19} color={colors.accentBright} />}
                        title="Reiniciar palabras usadas"
                        subtitle="Volvé a habilitar todas las palabras de todos los mazos"
                        onPress={() =>
                            dialog.confirm({
                                title: "¿Reiniciar palabras?",
                                message:
                                    "La app evita repetir las palabras que ya salieron. Esto borra esa memoria y todos los mazos vuelven a estar completos.",
                                confirmLabel: "Reiniciar",
                                tone: "warn",
                                onConfirm: () => {
                                    forgetUsedWords();
                                    haptics.success();
                                },
                            })
                        }
                    />
                    {gamesPlayed > 0 && (
                        <>
                            <Divider />
                            <Row
                                icon={<Trophy size={19} color={colors.accentBright} />}
                                title="Borrar el marcador"
                                subtitle={`${gamesPlayed} ${gamesPlayed === 1 ? "partida jugada" : "partidas jugadas"} en esta sesión`}
                                onPress={() =>
                                    dialog.confirm({
                                        title: "¿Borrar el marcador?",
                                        message: "Se pierden los puntos de esta sesión.",
                                        confirmLabel: "Borrar",
                                        onConfirm: () => {
                                            resetSession();
                                            haptics.success();
                                        },
                                    })
                                }
                            />
                        </>
                    )}
                </Group>

                <Group title="Ayuda" delay={160}>
                    <Row
                        icon={<BookOpen size={19} color={colors.accentBright} />}
                        title="Cómo se juega"
                        subtitle="Las reglas completas"
                        onPress={() => router.push("/rules")}
                    />
                    <Divider />
                    <Row
                        icon={<Share2 size={19} color={colors.accentBright} />}
                        title="Compartir la app"
                        subtitle="Pasásela al grupo"
                        onPress={share}
                    />
                </Group>

                <Animated.View entering={FadeInDown.delay(240).duration(motion.base)} style={styles.footer}>
                    <Text variant="label" tone="faint" center>
                        Infiltrao v{version}
                    </Text>
                    <Text
                        variant="small"
                        tone="faint"
                        center
                        style={styles.link}
                        onPress={() => Linking.openURL(SHARE_URL).catch(() => {})}
                        accessibilityRole="link"
                    >
                        Código fuente
                    </Text>
                </Animated.View>
            </ScrollView>
        </Screen>
    );
}

function Group({ title, delay, children }: { title: string; delay: number; children: React.ReactNode }) {
    return (
        <Animated.View entering={FadeInDown.delay(delay).duration(motion.base)} style={styles.group}>
            <Text variant="label" tone="faint" style={styles.groupTitle}>
                {title}
            </Text>
            <Surface padded={false} style={styles.groupBody}>
                {children}
            </Surface>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingBottom: space.xxl },
    group: { marginBottom: space.xl },
    groupTitle: { marginBottom: space.md, marginLeft: space.xs },
    groupBody: { paddingHorizontal: space.lg },
    footer: { alignItems: "center", marginTop: space.lg, gap: space.sm },
    link: { paddingVertical: space.sm, paddingHorizontal: space.lg },
});
