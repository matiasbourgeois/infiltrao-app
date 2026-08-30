import { ReactNode } from "react";
import { StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients, radius, space } from "../theme/tokens";

type Level = "flat" | "raised" | "outlined";

export interface SurfaceProps {
    children: ReactNode;
    level?: Level;
    padded?: boolean;
    style?: StyleProp<ViewStyle>;
}

/**
 * La tarjeta de vidrio: la unidad de agrupación de toda la app.
 *
 * El gradiente muy tenue de adentro es lo que la hace leer como vidrio y no
 * como un rectángulo gris: simula que la luz entra por arriba. Sin él, sobre un
 * fondo casi negro, todas las superficies se ven igual de muertas.
 */
export function Surface({ children, level = "raised", padded = true, style }: SurfaceProps) {
    return (
        <View
            style={[
                styles.base,
                level === "flat" && styles.flat,
                level === "outlined" && styles.outlined,
                padded && styles.padded,
                style,
            ]}
        >
            {level === "raised" && (
                <LinearGradient
                    colors={gradients.glass}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.6, y: 1 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                />
            )}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    base: {
        borderRadius: radius.xl,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairline,
        overflow: "hidden",
    },
    flat: { backgroundColor: "transparent", borderColor: "transparent" },
    outlined: { backgroundColor: "transparent", borderColor: colors.hairlineStrong },
    padded: { padding: space.xl },
});
