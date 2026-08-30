import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from "react-native-reanimated";
import { Text } from "./Text";
import { Button } from "./Button";
import { colors, radius, space } from "../theme/tokens";
import { useHaptics } from "../hooks/useHaptics";

/**
 * Diálogos del juego.
 *
 * `Alert.alert` dibuja el cuadro nativo del sistema: en Android aparece un
 * diálogo de Material blanco, con la tipografía de Google y los botones del
 * sistema, en el medio de una app negra con tipografía propia. Rompe la ilusión
 * justo en los momentos en que más importa — abandonar la partida, borrar un
 * mazo, pasar sin arriesgar.
 *
 * Esto es el reemplazo: mismo contrato de uso (título, mensaje, acciones) pero
 * con la piel de la app.
 */

export type DialogTone = "neutral" | "danger" | "warn";

export interface DialogAction {
    label: string;
    onPress?: () => void;
    /** La acción destacada. Si no hay ninguna, se destaca la última. */
    primary?: boolean;
    tone?: "primary" | "danger" | "warn" | "glass";
}

export interface DialogRequest {
    title: string;
    message?: string;
    tone?: DialogTone;
    actions: DialogAction[];
}

interface DialogApi {
    show: (request: DialogRequest) => void;
    /** Atajo para el caso más común: confirmar algo destructivo. */
    confirm: (options: {
        title: string;
        message?: string;
        confirmLabel: string;
        cancelLabel?: string;
        tone?: DialogTone;
        onConfirm: () => void;
    }) => void;
}

const DialogContext = createContext<DialogApi | null>(null);

export function useDialog(): DialogApi {
    const api = useContext(DialogContext);
    if (!api) throw new Error("useDialog necesita estar dentro de <DialogProvider>");
    return api;
}

export function DialogProvider({ children }: { children: ReactNode }) {
    const [request, setRequest] = useState<DialogRequest | null>(null);
    const haptics = useHaptics();

    const show = useCallback(
        (next: DialogRequest) => {
            if (next.tone === "danger") haptics.warning();
            setRequest(next);
        },
        [haptics]
    );

    const confirm = useCallback<DialogApi["confirm"]>(
        ({ title, message, confirmLabel, cancelLabel = "Cancelar", tone = "danger", onConfirm }) =>
            show({
                title,
                message,
                tone,
                actions: [
                    { label: cancelLabel, tone: "glass" },
                    { label: confirmLabel, onPress: onConfirm, primary: true, tone: tone === "danger" ? "danger" : "primary" },
                ],
            }),
        [show]
    );

    const api = useMemo(() => ({ show, confirm }), [show, confirm]);
    const dismiss = useCallback(() => setRequest(null), []);

    return (
        <DialogContext.Provider value={api}>
            {children}
            <DialogHost request={request} onDismiss={dismiss} />
        </DialogContext.Provider>
    );
}

function DialogHost({ request, onDismiss }: { request: DialogRequest | null; onDismiss: () => void }) {
    if (!request) return null;

    const accent =
        request.tone === "danger" ? colors.danger : request.tone === "warn" ? colors.warn : colors.accentBright;

    const run = (action: DialogAction) => {
        onDismiss();
        action.onPress?.();
    };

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
            <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={StyleSheet.absoluteFill}>
                {/* En Android el blur real es caro; ahí el velo sólido alcanza. */}
                {Platform.OS === "ios" ? (
                    <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} />
                ) : (
                    <View style={[StyleSheet.absoluteFill, styles.androidScrim]} />
                )}
                <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel="Cerrar" />
            </Animated.View>

            <View style={styles.center} pointerEvents="box-none">
                <Animated.View
                    entering={ZoomIn.springify().damping(18).mass(0.9)}
                    exiting={ZoomOut.duration(140)}
                    style={styles.card}
                >
                    <View style={[styles.accentBar, { backgroundColor: accent }]} />

                    <View style={styles.body}>
                        <Text variant="heading" center>
                            {request.title}
                        </Text>
                        {request.message ? (
                            <Text variant="body" tone="muted" center style={styles.message}>
                                {request.message}
                            </Text>
                        ) : null}
                    </View>

                    <View style={styles.actions}>
                        {request.actions.map((action, i) => (
                            <Button
                                key={action.label}
                                label={action.label}
                                size="md"
                                variant={action.tone ?? (action.primary || i === request.actions.length - 1 ? "primary" : "glass")}
                                onPress={() => run(action)}
                            />
                        ))}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    androidScrim: { backgroundColor: colors.scrim },
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
    card: {
        width: "100%",
        maxWidth: 400,
        borderRadius: radius.xxl,
        backgroundColor: "#15151F",
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairlineStrong,
        overflow: "hidden",
    },
    accentBar: { height: 4, width: "100%" },
    body: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.lg },
    message: { marginTop: space.sm },
    actions: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.sm },
});
