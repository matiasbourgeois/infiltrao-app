import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import { colors, space } from "../theme/tokens";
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
        <Sheet visible onDismiss={onDismiss} accent={accent}>
            <Text variant="heading" center>
                {request.title}
            </Text>
            {request.message ? (
                <Text variant="body" tone="muted" center style={styles.message}>
                    {request.message}
                </Text>
            ) : null}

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
        </Sheet>
    );
}

const styles = StyleSheet.create({
    message: { marginTop: space.sm },
    actions: { marginTop: space.xl, gap: space.sm },
});
