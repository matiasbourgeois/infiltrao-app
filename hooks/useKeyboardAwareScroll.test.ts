import React from "react";
import renderer, { act } from "react-test-renderer";
import { Dimensions, Keyboard, Platform, View } from "react-native";
import { useKeyboardAwareScroll } from "./useKeyboardAwareScroll";

/**
 * El teclado tapaba lo que se estaba escribiendo.
 *
 * En la lista de nombres, del segundo jugador en adelante, el campo enfocado
 * quedaba abajo del teclado. Pasaba sólo en Android: con `edgeToEdgeEnabled` la
 * ventana ya no se achica cuando el teclado sube.
 *
 * Estos tests corren la cuenta que decide cuánto desplazar. La posición del
 * campo se simula, porque en el test no hay nada dibujado de verdad.
 */

const WINDOW_HEIGHT = 800;
const KEYBOARD_HEIGHT = 300;
/** Todo lo que quede más abajo que esto lo tapa el teclado. */
const KEYBOARD_TOP = WINDOW_HEIGHT - KEYBOARD_HEIGHT; // 500

/** Un campo dibujado a `top` píxeles del borde de la pantalla. */
function fakeField(top: number, height = 52) {
    return {
        measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(0, top, 300, height),
    } as unknown as View;
}

/**
 * Monta el hook sin un componente de por medio.
 *
 * `useCallback` y `useRef` necesitan un render en curso, así que se usa el
 * renderer con un componente sonda que sólo devuelve lo que el hook expone.
 */
function mount(os: "android" | "ios" = "android") {
    Platform.OS = os;
    let api: ReturnType<typeof useKeyboardAwareScroll>;

    function Probe() {
        api = useKeyboardAwareScroll();
        return null;
    }

    let tree: renderer.ReactTestRenderer;
    act(() => {
        tree = renderer.create(React.createElement(Probe));
    });
    return {
        get api() {
            return api;
        },
        unmount: () => act(() => tree.unmount()),
    };
}

const scrollTo = jest.fn();
const realOS = Platform.OS;

/**
 * Los avisos del teclado, para poder dispararlos a mano.
 *
 * `Keyboard.emit` no existe con el mock de jest-expo, así que se intercepta el
 * alta del listener.
 */
let keyboardListeners: Record<string, ((event: unknown) => void)[]> = {};

function emitKeyboard(event: string, payload: unknown) {
    act(() => {
        (keyboardListeners[event] ?? []).forEach((listener) => listener(payload));
    });
}

afterEach(() => {
    Platform.OS = realOS;
    jest.restoreAllMocks();
});

beforeEach(() => {
    scrollTo.mockClear();
    keyboardListeners = {};
    jest.spyOn(Keyboard, "addListener").mockImplementation((event, listener) => {
        (keyboardListeners[event] ??= []).push(listener as (event: unknown) => void);
        return { remove: jest.fn() } as never;
    });
    // El hook espera un cuadro antes de medir, para que el layout ya esté
    // asentado. Acá corre en el acto: no hay nada que esperar.
    jest.spyOn(global, "requestAnimationFrame").mockImplementation((cb) => {
        cb(0);
        return 0;
    });
    jest.spyOn(Dimensions, "get").mockReturnValue({
        width: 400,
        height: WINDOW_HEIGHT,
        scale: 3,
        fontScale: 1,
    });
});

/** Simula que el teclado subió. */
function showKeyboard() {
    emitKeyboard("keyboardDidShow", { endCoordinates: { height: KEYBOARD_HEIGHT } });
}

describe("dejar visible el campo enfocado", () => {
    it("desplaza lo justo para despegar el campo del teclado", () => {
        const probe = mount();
        (probe.api.scrollRef as { current: unknown }).current = { scrollTo };

        // El campo termina 40px abajo del borde del teclado.
        probe.api.registerField("j2")(fakeField(KEYBOARD_TOP + 40 - 52));
        showKeyboard();
        act(() => probe.api.onFieldFocus("j2")());

        // Los 40 tapados más el aire que se le deja arriba del teclado.
        expect(scrollTo).toHaveBeenCalledWith({ y: 60, animated: true });
        probe.unmount();
    });

    it("suma el desplazamiento que ya traía la lista", () => {
        const probe = mount();
        (probe.api.scrollRef as { current: unknown }).current = { scrollTo };
        // Sin esto, con la lista ya desplazada el destino se calculaba desde
        // cero y el campo saltaba para arriba en vez de acomodarse.
        act(() => probe.api.onScroll({ nativeEvent: { contentOffset: { y: 120 } } } as never));

        probe.api.registerField("j5")(fakeField(KEYBOARD_TOP + 40 - 52));
        showKeyboard();
        act(() => probe.api.onFieldFocus("j5")());

        expect(scrollTo).toHaveBeenCalledWith({ y: 180, animated: true });
        probe.unmount();
    });

    it("no se mueve si el campo ya se ve entero", () => {
        const probe = mount();
        (probe.api.scrollRef as { current: unknown }).current = { scrollTo };

        probe.api.registerField("j1")(fakeField(100));
        showKeyboard();
        act(() => probe.api.onFieldFocus("j1")());

        expect(scrollTo).not.toHaveBeenCalled();
        probe.unmount();
    });

    it("atiende el foco que llegó antes que el teclado", () => {
        // El orden real es al revés del intuitivo: primero se enfoca el campo y
        // recién después sube el teclado. Si el foco no quedara pendiente, no
        // se desplazaría nada.
        const probe = mount();
        (probe.api.scrollRef as { current: unknown }).current = { scrollTo };
        probe.api.registerField("j2")(fakeField(KEYBOARD_TOP + 40 - 52));

        act(() => probe.api.onFieldFocus("j2")());
        expect(scrollTo).not.toHaveBeenCalled();

        showKeyboard();

        expect(scrollTo).toHaveBeenCalledWith({ y: 60, animated: true });
        probe.unmount();
    });

    it("hace lugar abajo para que el último campo tenga a dónde subir", () => {
        const probe = mount();
        expect(probe.api.keyboardPadding).toBe(0);

        showKeyboard();
        expect(probe.api.keyboardPadding).toBe(KEYBOARD_HEIGHT);

        emitKeyboard("keyboardDidHide", {});
        expect(probe.api.keyboardPadding).toBe(0);
        probe.unmount();
    });

    it("en iOS no hace nada: de eso ya se encarga KeyboardAvoidingView", () => {
        // Hacer las dos cosas compensaría dos veces y se pasaría de largo.
        const probe = mount("ios");
        (probe.api.scrollRef as { current: unknown }).current = { scrollTo };

        probe.api.registerField("j2")(fakeField(KEYBOARD_TOP + 40 - 52));
        showKeyboard();
        act(() => probe.api.onFieldFocus("j2")());

        expect(scrollTo).not.toHaveBeenCalled();
        expect(probe.api.keyboardPadding).toBe(0);
        probe.unmount();
    });
});
