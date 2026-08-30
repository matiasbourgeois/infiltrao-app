import { forwardRef, ReactNode, Ref } from "react";
import {
    StyleSheet,
    TextInput,
    TextInputProps,
    View,
    ViewStyle,
    StyleProp,
    Switch,
    Pressable,
} from "react-native";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Text } from "./Text";
import { colors, fonts, HIT_SIZE, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

export interface FieldProps extends TextInputProps {
    /** Número o inicial a la izquierda, para listas de jugadores o palabras. */
    badge?: string;
    invalid?: boolean;
    containerStyle?: StyleProp<ViewStyle>;
    trailing?: ReactNode;
    /** Para que el scroll sepa dónde está este campo y pueda traerlo a la vista. */
    containerRef?: Ref<View>;
}

/** Campo de texto sobre vidrio. El borde se pone rojo si el valor no sirve. */
export const Field = forwardRef<TextInput, FieldProps>(function Field(
    { badge, invalid, containerStyle, trailing, style, containerRef, ...rest },
    ref
) {
    return (
        <View ref={containerRef} style={[styles.field, invalid && styles.fieldInvalid, containerStyle]}>
            {badge ? (
                <View style={styles.badge}>
                    <Text variant="small" tone="faint">
                        {badge}
                    </Text>
                </View>
            ) : null}
            <TextInput
                ref={ref}
                placeholderTextColor={colors.textFaint}
                selectionColor={colors.accentBright}
                {...rest}
                style={[styles.input, style]}
            />
            {trailing}
        </View>
    );
});

export interface RowProps {
    icon?: ReactNode;
    title: string;
    subtitle?: string;
    /** Control a la derecha; si no hay y sí `onPress`, se dibuja un chevron. */
    trailing?: ReactNode;
    onPress?: () => void;
    danger?: boolean;
}

/** Fila de ajustes o de lista. */
export function Row({ icon, title, subtitle, trailing, onPress, danger }: RowProps) {
    const haptics = useHaptics();

    const body = (
        <View style={styles.row}>
            {icon ? <View style={styles.rowIcon}>{icon}</View> : null}
            <View style={styles.rowText}>
                <Text variant="bodyStrong" tone={danger ? "danger" : "default"}>
                    {title}
                </Text>
                {subtitle ? (
                    <Text variant="small" tone="muted" style={styles.rowSubtitle}>
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            {trailing ?? (onPress ? <ChevronRight size={18} color={colors.textFaint} /> : null)}
        </View>
    );

    if (!onPress) return body;

    return (
        <Pressable
            onPress={() => {
                haptics.light();
                onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={title}
            style={({ pressed }) => [pressed && styles.rowPressed]}
        >
            {body}
        </Pressable>
    );
}

/** El interruptor, con los colores de la app. */
export function Toggle({
    value,
    onChange,
    label,
}: {
    value: boolean;
    onChange: () => void;
    label: string;
}) {
    const haptics = useHaptics();
    return (
        <Switch
            value={value}
            onValueChange={() => {
                haptics.light();
                onChange();
            }}
            accessibilityLabel={label}
            trackColor={{ false: "rgba(255,255,255,0.12)", true: colors.accent }}
            thumbColor={colors.text}
            ios_backgroundColor="rgba(255,255,255,0.12)"
        />
    );
}

/** Una cifra con su rótulo. Para los conteos entre rondas. */
export function Stat({ value, label, tone = "default" }: { value: string | number; label: string; tone?: "default" | "accent" | "warn" }) {
    return (
        <View style={styles.stat}>
            <Text variant="title" tone={tone === "default" ? "default" : tone} center>
                {value}
            </Text>
            <Text variant="label" tone="faint" center style={styles.statLabel}>
                {label}
            </Text>
        </View>
    );
}

export function Divider() {
    return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
    field: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: HIT_SIZE + 4,
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
        gap: space.md,
    },
    fieldInvalid: { borderColor: colors.danger },
    badge: {
        width: 30,
        height: 30,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceStrong,
        alignItems: "center",
        justifyContent: "center",
    },
    input: {
        flex: 1,
        color: colors.text,
        fontFamily: fonts.semibold,
        fontSize: 16,
        paddingVertical: space.md,
    },

    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.lg,
        paddingVertical: space.md,
        minHeight: HIT_SIZE + 8,
    },
    rowPressed: { opacity: 0.6 },
    rowIcon: {
        width: 38,
        height: 38,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceStrong,
        alignItems: "center",
        justifyContent: "center",
    },
    rowText: { flex: 1 },
    rowSubtitle: { marginTop: 1 },

    stat: { alignItems: "center", paddingHorizontal: space.xl },
    statLabel: { marginTop: space.xs },

    divider: { height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.hairline },
});
