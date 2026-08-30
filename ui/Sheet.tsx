import { ReactNode } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from "react-native-reanimated";
import { colors, radius, space } from "../theme/tokens";

export interface SheetProps {
    visible: boolean;
    onDismiss: () => void;
    children: ReactNode;
    /** Franja de color arriba de la tarjeta. */
    accent?: string;
    /** Con `false`, tocar el velo no cierra. */
    dismissOnBackdrop?: boolean;
}

/**
 * El armazón de cualquier cosa que se muestre encima de la app.
 *
 * Lo usan el diálogo y el recordatorio de palabra de la ronda. Antes cada uno
 * tenía su propia copia —byte por byte la misma— del velo, la tarjeta y las
 * animaciones, así que un ajuste en uno dejaba al otro distinto.
 */
export function Sheet({ visible, onDismiss, children, accent, dismissOnBackdrop = true }: SheetProps) {
    if (!visible) return null;

    return (
        <Modal
            visible
            transparent
            animationType="none"
            // Sin esto, bajo edge-to-edge el velo no llega a cubrir las barras
            // del sistema y se ve una franja clara arriba y abajo.
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={onDismiss}
        >
            <Animated.View
                entering={FadeIn.duration(160)}
                exiting={FadeOut.duration(120)}
                style={StyleSheet.absoluteFill}
            >
                {/* En Android el desenfoque real es caro; ahí el velo sólido alcanza. */}
                {Platform.OS === "ios" ? (
                    <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} />
                ) : (
                    <View style={[StyleSheet.absoluteFill, styles.scrim]} />
                )}
                {dismissOnBackdrop && (
                    <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel="Cerrar" />
                )}
            </Animated.View>

            <View style={styles.center} pointerEvents="box-none">
                <Animated.View
                    entering={ZoomIn.springify().damping(18).mass(0.9)}
                    exiting={ZoomOut.duration(140)}
                    style={styles.card}
                >
                    {accent ? <View style={[styles.accentBar, { backgroundColor: accent }]} /> : null}
                    <View style={styles.body}>{children}</View>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    scrim: { backgroundColor: colors.scrim },
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
    card: {
        width: "100%",
        maxWidth: 400,
        borderRadius: radius.xxl,
        backgroundColor: colors.card,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairlineStrong,
        overflow: "hidden",
    },
    accentBar: { height: 4, width: "100%" },
    body: { padding: space.xl },
});
