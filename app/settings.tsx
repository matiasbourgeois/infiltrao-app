import { View, Text, TouchableOpacity, ScrollView, Switch, Linking, Share, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Constants from "expo-constants";
import BookOpen from "lucide-react-native/icons/book-open";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import Share2 from "lucide-react-native/icons/share-2";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import Zap from "lucide-react-native/icons/zap";
import { COLORS } from "../constants/theme";
import { LinearGradient } from "expo-linear-gradient";
import { useHaptics } from "../hooks/useHaptics";
import { useSettingsStore } from "../store/useSettingsStore";
import { useDeckStore } from "../store/useDeckStore";
import { useGameStore } from "../store/useGameStore";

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
    const version = Constants.expoConfig?.version ?? "1.0.0";

    const handleShare = async () => {
        haptics.light();
        try {
            await Share.share({
                message: `Jugá al Infiltrao, el juego del pueblo. ${SHARE_URL}`,
            });
        } catch {
            // El usuario canceló el share sheet.
        }
    };

    const handleResetWords = () => {
        Alert.alert(
            "Reiniciar palabras",
            "La app evita repetir las palabras que ya salieron. Esto borra esa memoria y todos los mazos vuelven a estar completos.",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Reiniciar",
                    style: "destructive",
                    onPress: () => {
                        forgetUsedWords();
                        haptics.success();
                    },
                },
            ]
        );
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#FDFCFE", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <View className="flex-1 px-7 pt-6">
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
                        <Text className="ml-5 text-4xl font-black text-gray-900 tracking-tighter">Ajustes</Text>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
                        <Group title="Juego">
                            <Row
                                icon={<ShieldCheck size={20} color={COLORS.primary.DEFAULT} />}
                                title="Modo Familiar"
                                subtitle="Saca del sorteo lo que no va con chicos en la mesa"
                            >
                                <Switch
                                    trackColor={{ false: "#E2E8F0", true: COLORS.primary.DEFAULT }}
                                    thumbColor="#FFFFFF"
                                    value={familyMode}
                                    onValueChange={() => {
                                        haptics.light();
                                        toggleFamilyMode();
                                    }}
                                    accessibilityLabel="Modo Familiar"
                                />
                            </Row>

                            <Divider />

                            <Row
                                icon={<Zap size={20} color={COLORS.primary.DEFAULT} />}
                                title="Vibración"
                                subtitle="Respuesta táctil al tocar"
                            >
                                <Switch
                                    trackColor={{ false: "#E2E8F0", true: COLORS.primary.DEFAULT }}
                                    thumbColor="#FFFFFF"
                                    value={hapticsEnabled}
                                    onValueChange={() => {
                                        haptics.light();
                                        toggleHaptics();
                                    }}
                                    accessibilityLabel="Vibración"
                                />
                            </Row>
                        </Group>

                        <Group title="Partidas">
                            <PressableRow
                                icon={<RotateCcw size={20} color={COLORS.primary.DEFAULT} />}
                                title="Reiniciar palabras usadas"
                                subtitle="Volvé a habilitar todas las palabras de todos los mazos"
                                onPress={handleResetWords}
                            />
                            {gamesPlayed > 0 && (
                                <>
                                    <Divider />
                                    <PressableRow
                                        icon={<RotateCcw size={20} color={COLORS.gray[500]} />}
                                        title="Borrar el marcador"
                                        subtitle={`${gamesPlayed} ${gamesPlayed === 1 ? "partida jugada" : "partidas jugadas"} en esta sesión`}
                                        onPress={() => {
                                            resetSession();
                                            haptics.success();
                                        }}
                                    />
                                </>
                            )}
                        </Group>

                        <Group title="Ayuda">
                            <PressableRow
                                icon={<BookOpen size={20} color={COLORS.primary.DEFAULT} />}
                                title="Cómo se juega"
                                subtitle="Las reglas completas"
                                onPress={() => {
                                    haptics.light();
                                    router.push("/rules");
                                }}
                            />
                            <Divider />
                            <PressableRow
                                icon={<Share2 size={20} color={COLORS.primary.DEFAULT} />}
                                title="Compartir la app"
                                subtitle="Pasásela al grupo"
                                onPress={handleShare}
                            />
                        </Group>

                        <View className="items-center py-8">
                            <Text className="text-gray-300 font-bold text-[11px] uppercase tracking-[4px]">
                                Infiltrao v{version}
                            </Text>
                            <TouchableOpacity
                                onPress={() => Linking.openURL(SHARE_URL).catch(() => {})}
                                accessibilityRole="link"
                                accessibilityLabel="Código fuente"
                                hitSlop={12}
                                className="mt-3 py-3 px-6"
                            >
                                <Text className="text-gray-500 font-bold text-xs">Código fuente</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </SafeAreaView>
        </View>
    );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View className="mb-8">
            <Text className="text-gray-500 font-black text-[11px] uppercase tracking-[4px] mb-4 px-1">
                {title}
            </Text>
            <View className="bg-gray-50 rounded-[28px] px-5 py-2 border border-gray-100">{children}</View>
        </View>
    );
}

function Row({
    icon,
    title,
    subtitle,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    children?: React.ReactNode;
}) {
    return (
        <View className="flex-row items-center justify-between py-4">
            <View className="flex-row items-center flex-1 mr-3">
                <View className="bg-white p-3 rounded-2xl mr-4 border border-gray-100">{icon}</View>
                <View className="flex-1">
                    <Text className="text-gray-900 font-black text-base">{title}</Text>
                    {subtitle && (
                        <Text className="text-gray-500 font-medium text-xs mt-0.5 leading-4">{subtitle}</Text>
                    )}
                </View>
            </View>
            {children}
        </View>
    );
}

function PressableRow(props: {
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            onPress={props.onPress}
            accessibilityRole="button"
            accessibilityLabel={props.title}
            activeOpacity={0.7}
        >
            <Row icon={props.icon} title={props.title} subtitle={props.subtitle}>
                <ChevronRight size={18} color={COLORS.gray[300]} />
            </Row>
        </TouchableOpacity>
    );
}

function Divider() {
    return <View className="h-[1px] bg-gray-200/60 ml-16" />;
}
