import { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, NativeScrollEvent, NativeSyntheticEvent, Platform, ScrollView, View } from "react-native";

/** Aire entre el campo enfocado y el borde superior del teclado. */
const MARGIN = 20;

/**
 * Sólo hace falta en Android; ver el comentario del hook.
 *
 * Se consulta al usarlo y no al importar el módulo: como constante, el valor
 * quedaba fijado en la carga y no había forma de probar las dos plataformas.
 */
const enabled = () => Platform.OS === "android";

/**
 * Deja visible el campo enfocado cuando sube el teclado.
 *
 * En Android, con `edgeToEdgeEnabled`, la ventana ya no se achica cuando sube
 * el teclado, y `KeyboardAvoidingView` con "height" es poco confiable ahí — así
 * que en la lista de nombres, del segundo jugador en adelante, el teclado
 * tapaba lo que se estaba escribiendo.
 *
 * En iOS no corre nada de esto: el `KeyboardAvoidingView` con "padding" achica
 * el marco y el ScrollView nativo ya trae el campo enfocado a la vista solo.
 * Hacer las dos cosas compensaría dos veces y se pasaría de largo.
 *
 * La cuenta se hace contra la pantalla y no contra el contenido del scroll: la
 * posición de un campo dentro de su tarjeta no dice nada de dónde termina
 * dibujado, y medir en coordenadas de pantalla funciona igual sin importar
 * cuántos contenedores haya en el medio.
 */
export function useKeyboardAwareScroll() {
    const scrollRef = useRef<ScrollView>(null);
    /** La vista de cada campo, para poder medirla. */
    const fields = useRef<Record<string, View | null>>({});
    const scrollY = useRef(0);
    const keyboardHeight = useRef(0);
    const [padding, setPadding] = useState(0);
    /** Campo que pidió aparecer antes de que el teclado terminara de subir. */
    const pending = useRef<string | null>(null);

    const bringIntoView = useCallback((key: string) => {
        const view = fields.current[key];
        if (!view || keyboardHeight.current === 0) return;

        view.measureInWindow((_x, y, _w, height) => {
            const keyboardTop = Dimensions.get("window").height - keyboardHeight.current;
            const overlap = y + height + MARGIN - keyboardTop;
            if (overlap > 0) {
                scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
            }
        });
    }, []);

    useEffect(() => {
        if (!enabled()) return;

        const show = Keyboard.addListener("keyboardDidShow", (event) => {
            keyboardHeight.current = event.endCoordinates?.height ?? 0;
            setPadding(keyboardHeight.current);
            if (pending.current) {
                const key = pending.current;
                pending.current = null;
                // Un respiro para que el layout ya tenga la posición final.
                requestAnimationFrame(() => bringIntoView(key));
            }
        });

        const hide = Keyboard.addListener("keyboardDidHide", () => {
            keyboardHeight.current = 0;
            setPadding(0);
        });

        return () => {
            show.remove();
            hide.remove();
        };
    }, [bringIntoView]);

    /** Cada campo pasa esto como `ref` para poder ser medido. */
    const registerField = useCallback(
        (key: string) => (view: View | null) => {
            fields.current[key] = view;
        },
        []
    );

    /** Cada campo llama a esto en su `onFocus`. */
    const onFieldFocus = useCallback(
        (key: string) => () => {
            if (keyboardHeight.current > 0) bringIntoView(key);
            else pending.current = key; // Todavía no subió: lo hacemos al llegar.
        },
        [bringIntoView]
    );

    const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollY.current = event.nativeEvent.contentOffset.y;
    }, []);

    return {
        scrollRef,
        registerField,
        onFieldFocus,
        onScroll,
        /** Relleno extra abajo: sin esto el último campo no tiene a dónde subir. */
        keyboardPadding: padding,
    };
}
