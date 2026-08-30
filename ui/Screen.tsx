import { ReactNode } from "react";
import { Pressable, StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Backdrop } from "./Backdrop";
import { Text } from "./Text";
import { colors, HIT_SIZE, motion, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

export interface ScreenProps {
    children: ReactNode;
    /** Apaga el movimiento del fondo donde distrae. */
    still?: boolean;
    tint?: "accent" | "warn";
    /** Sin padding lateral, para pantallas con carruseles a sangre. */
    bleed?: boolean;
    style?: StyleProp<ViewStyle>;
}

/** El armazón de toda pantalla: fondo, área segura y márgenes. */
export function Screen({ children, still, tint, bleed, style }: ScreenProps) {
    return (
        <View style={styles.root}>
            <Backdrop still={still} tint={tint} />
            <SafeAreaView style={styles.safe}>
                <View style={[styles.content, !bleed && styles.gutter, style]}>{children}</View>
            </SafeAreaView>
        </View>
    );
}

export interface HeaderProps {
    title: string;
    /** Rótulo chico arriba del título. */
    eyebrow?: string;
    onBack?: () => void;
    right?: ReactNode;
}

export function Header({ title, eyebrow, onBack, right }: HeaderProps) {
    return (
        <Animated.View entering={FadeInDown.duration(motion.base)} style={styles.header}>
            {onBack && <IconButton label="Volver" onPress={onBack} icon={<ChevronLeft size={22} color={colors.text} />} />}
            <View style={styles.headerText}>
                {eyebrow ? (
                    <Text variant="label" tone="accent">
                        {eyebrow}
                    </Text>
                ) : null}
                <Text variant="title" numberOfLines={1} adjustsFontSizeToFit>
                    {title}
                </Text>
            </View>
            {right}
        </Animated.View>
    );
}

export function IconButton({
    icon,
    label,
    onPress,
}: {
    icon: ReactNode;
    label: string;
    onPress: () => void;
}) {
    const haptics = useHaptics();
    return (
        <Pressable
            onPress={() => {
                haptics.light();
                onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={label}
            hitSlop={10}
            style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
        >
            {icon}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    safe: { flex: 1 },
    content: { flex: 1 },
    gutter: { paddingHorizontal: space.xl },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.lg,
        paddingTop: space.lg,
        paddingBottom: space.xl,
    },
    headerText: { flex: 1 },
    iconButton: {
        width: HIT_SIZE,
        height: HIT_SIZE,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
    },
    iconButtonPressed: { backgroundColor: colors.surfacePressed },
});
