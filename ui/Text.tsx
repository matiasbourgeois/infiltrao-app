import { Text as RNText, TextProps as RNTextProps, StyleSheet } from "react-native";
import { colors, type } from "../theme/tokens";

type Variant = keyof typeof type;
type Tone = "default" | "muted" | "faint" | "accent" | "warn" | "good" | "danger" | "onAccent";

const TONE: Record<Tone, string> = {
    default: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    accent: colors.accentBright,
    warn: colors.warn,
    good: colors.good,
    danger: colors.danger,
    onAccent: colors.textOnAccent,
};

export interface TextProps extends RNTextProps {
    variant?: Variant;
    tone?: Tone;
    center?: boolean;
}

/**
 * Todo el texto de la app pasa por acá.
 *
 * Sirve para dos cosas. Una: que ningún tamaño ni peso se invente fuera de la
 * escala. La otra: `maxFontSizeMultiplier`, que evita que los títulos grandes
 * revienten su tarjeta cuando el sistema tiene la fuente al máximo — antes eso
 * había que acordarse de poner a mano en cada lugar, y se olvidaba.
 */
export function Text({ variant = "body", tone = "default", center, style, ...rest }: TextProps) {
    const scalable = variant === "body" || variant === "bodyStrong" || variant === "small";
    return (
        <RNText
            {...rest}
            maxFontSizeMultiplier={scalable ? 1.6 : 1.25}
            style={[
                styles.base,
                type[variant] as object,
                { color: TONE[tone] },
                center && styles.center,
                style,
            ]}
        />
    );
}

const styles = StyleSheet.create({
    base: { includeFontPadding: false },
    center: { textAlign: "center" },
});
