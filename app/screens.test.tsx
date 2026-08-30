import React from "react";
import { AppState, StyleSheet } from "react-native";
import renderer, { act } from "react-test-renderer";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useGameStore } from "../store/useGameStore";
import { useDeckStore } from "../store/useDeckStore";
import { INITIAL_DECKS } from "../data/decks";
import { GamePhase } from "../types/game";
import { DialogProvider } from "../ui/Dialog";
import Home from "./index";
import Rules from "./rules";
import Settings from "./settings";
import DecksIndex from "./decks/index";
import DeckCreate from "./decks/create";
import GameSetup from "./game/setup";
import RoleReveal from "./game/role-reveal";
import Starting from "./game/starting";
import Round from "./game/round";
import Vote from "./game/vote";
import Guess from "./game/guess";
import Elimination from "./game/elimination";
import Result from "./game/result";

/**
 * Humo: que cada pantalla renderice sin explotar.
 *
 * `tsc` no atrapa un `undefined` en tiempo de ejecución, ni un import roto, ni
 * un hook mal usado. Esto sí, y cuesta poco.
 */

jest.mock("@react-native-async-storage/async-storage", () => ({
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
}));

// El router se define adentro de la fábrica: `jest.mock` se hoistea por encima
// de las declaraciones del módulo, así que una const de afuera todavía no
// existe cuando la fábrica corre.
jest.mock("expo-router", () => {
    const router = {
        push: jest.fn(),
        replace: jest.fn(),
        back: jest.fn(),
        dismissAll: jest.fn(),
        canGoBack: jest.fn(() => true),
    };
    return {
        router,
        useRouter: () => router,
        useLocalSearchParams: () => ({}),
        Stack: Object.assign(({ children }: { children?: React.ReactNode }) => children ?? null, {
            Screen: () => null,
        }),
    };
});

const { router: mockRouter } = jest.requireMock("expo-router");

jest.mock("expo-constants", () => ({ expoConfig: { version: "1.0.0" } }));
jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));

const testDeck = INITIAL_DECKS[1];

/** Deja el store en una partida real, en la fase pedida. */
function seedGame(phase: GamePhase) {
    const store = useGameStore.getState();
    store.setDeck(testDeck);
    store.setPlayerCount(5);
    store.setImpostorCount(1);
    store.setPlayerNames(["Ana", "Beto", "Cami", "Dani", "Edu"]);
    store.startGame();
    useGameStore.setState({ gamePhase: phase });
}

/** Métricas fijas: en el test no hay ventana real de la que leerlas. */
const METRICS = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/**
 * El árbol mínimo que necesita cualquier pantalla: área segura y el proveedor
 * de diálogos, que es lo que reemplazó a las alertas del sistema.
 */
function render(Component: React.ComponentType) {
    let tree: renderer.ReactTestRenderer | undefined;
    act(() => {
        tree = renderer.create(
            React.createElement(
                SafeAreaProvider,
                { initialMetrics: METRICS },
                React.createElement(DialogProvider, null, React.createElement(Component))
            )
        );
    });
    return tree!;
}

/**
 * Verifica que la pantalla haya puesto algo adentro del armazón del test.
 *
 * `toJSON()` no sirve para esto: devuelve el provider, que existe siempre. Con
 * esa aserción, una pantalla que renderiza `null` —porque su guarda de fase
 * rebota, por ejemplo— pasaba el test igual.
 */
function expectRendered(tree: renderer.ReactTestRenderer) {
    const root = tree.toJSON() as renderer.ReactTestRendererJSON;
    expect(root).toBeTruthy();
    expect(root.children).not.toBeNull();
    act(() => tree.unmount());
}

/** La pantalla no dibujó nada: sólo queda el armazón del test. */
function expectBlank(tree: renderer.ReactTestRenderer) {
    const root = tree.toJSON() as renderer.ReactTestRendererJSON;
    expect(root.children).toBeNull();
}

beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
    useGameStore.getState().stopTimer();
    useGameStore.setState({
        currentDeck: null,
        players: [],
        secretWord: null,
        gamePhase: "config",
        currentPlayerIndex: 0,
        roundNumber: 1,
        winner: null,
        lastEliminatedId: null,
        lastGuessWasRight: null,
        scores: [],
        gamesPlayed: 0,
        lastImpostorIds: [],
    });
    useDeckStore.setState({ customDecks: [], usedWords: {} });
});

afterEach(() => {
    useGameStore.getState().stopTimer();
});

describe("pantallas fuera de partida", () => {
    it.each([
        ["Home", Home],
        ["Reglas", Rules],
        ["Ajustes", Settings],
        ["Biblioteca de mazos", DecksIndex],
        ["Creador de mazos", DeckCreate],
    ])("%s renderiza", (_name, Component) => {
        expectRendered(render(Component as React.ComponentType));
    });

    it("la configuración de partida renderiza con un mazo elegido", () => {
        useGameStore.getState().setDeck(testDeck);
        expectRendered(render(GameSetup));
    });
});

describe("pantallas de partida", () => {
    it.each([
        ["Revelación de roles", RoleReveal, "reveal"],
        ["Quién empieza", Starting, "starting"],
        ["Ronda", Round, "playing"],
        ["Votación", Vote, "playing"],
        ["Adivinanza", Guess, "guess"],
        ["Eliminación", Elimination, "elimination"],
        ["Resultado", Result, "result"],
    ])("%s renderiza con una partida en curso", (_name, Component, phase) => {
        seedGame(phase as GamePhase);
        if (phase === "guess" || phase === "elimination") {
            useGameStore.setState({ lastEliminatedId: 0 });
        }
        if (phase === "result") {
            useGameStore.setState({ winner: "Civiles" });
        }

        expectRendered(render(Component as React.ComponentType));
    });
});

describe("la guarda de fase", () => {
    it.each([
        ["Ronda", Round],
        ["Votación", Vote],
        ["Adivinanza", Guess],
        ["Eliminación", Elimination],
        ["Resultado", Result],
        ["Revelación de roles", RoleReveal],
        ["Quién empieza", Starting],
    ])("%s no renderiza nada y manda a la home si se abre en frío", (_name, Component) => {
        // Es el caso del deep link: `infiltrao://game/round` sin partida.
        // Antes quedaba una pantalla en blanco sin salida.
        const tree = render(Component as React.ComponentType);
        expectBlank(tree);

        // Con stack por detrás hay que desarmarlo entero: un `replace` desde una
        // ruta de juego reemplaza sólo la de arriba y deja dos veces la home.
        expect(mockRouter.dismissAll).toHaveBeenCalled();
        expect(mockRouter.replace).not.toHaveBeenCalled();
        act(() => tree.unmount());
    });

    it("usa replace si ya está en la raíz del stack", () => {
        mockRouter.canGoBack.mockReturnValue(false);
        const tree = render(Round);
        expect(mockRouter.replace).toHaveBeenCalledWith("/");
        expect(mockRouter.dismissAll).not.toHaveBeenCalled();
        act(() => tree.unmount());
    });
});

/** Busca el control pulsable que lleva ese `accessibilityLabel`. */
function findByLabel(tree: renderer.ReactTestRenderer, label: string) {
    const hits = tree.root.findAll(
        (node) => node.props?.accessibilityLabel === label && typeof node.props?.onPress === "function",
        { deep: false }
    );
    if (hits.length === 0) throw new Error(`No hay ningún control con la etiqueta "${label}"`);
    return hits[0];
}

/** ¿Existe un control con esa etiqueta? */
function hasLabel(tree: renderer.ReactTestRenderer, label: string) {
    return tree.root.findAll((node) => node.props?.accessibilityLabel === label, { deep: false }).length > 0;
}

/**
 * Simula que la app se va a segundo plano.
 *
 * `AppState.emit` no existe con el mock de jest-expo, así que se intercepta el
 * alta del listener y se lo llama a mano.
 */
function backgroundTheApp() {
    for (const call of appStateListeners) call("background");
}

let appStateListeners: ((state: string) => void)[] = [];

beforeEach(() => {
    appStateListeners = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation((type, handler) => {
        if (type === "change") appStateListeners.push(handler as (state: string) => void);
        return { remove: jest.fn() } as never;
    });
});

/** Deja fijo el orden del sorteo para poder afirmar quién va primero. */
function forceRevealOrder(order: number[]) {
    useGameStore.setState({ revealOrder: order, currentPlayerIndex: 0 });
}


/** Todo el texto que la pantalla puso en pantalla, en un solo string. */
function textOf(tree: renderer.ReactTestRenderer): string {
    const out: string[] = [];
    const walk = (node: renderer.ReactTestRendererJSON | string | null) => {
        if (node === null) return;
        if (typeof node === "string") return void out.push(node);
        node.children?.forEach(walk);
    };
    walk(tree.toJSON() as renderer.ReactTestRendererJSON);
    return out.join(" ");
}

describe("la votación tiene vuelta atrás", () => {
    it("el botón de volver lleva a la ronda sin votar", () => {
        // Alguien tocó "ir a votar" por error y la pantalla no tenía salida: la
        // única forma de irse era votando, y eso eliminaba a un jugador.
        seedGame("playing");
        const tree = render(Vote);

        act(() => findByLabel(tree, "Volver").props.onPress());

        expect(mockRouter.replace).toHaveBeenCalledWith("/game/round");
        // Y nadie quedó afuera por haber vuelto.
        expect(useGameStore.getState().players.some((p) => p.eliminated)).toBe(false);
        act(() => tree.unmount());
    });
});

describe("la revelación de roles", () => {
    it("sigue el orden sorteado y no el de la lista de nombres", () => {
        seedGame("reveal");
        // Cami primero: si la pantalla usara el índice como posición en la lista,
        // mostraría a Ana.
        const cami = useGameStore.getState().players.find((p) => p.name === "Cami")!;
        forceRevealOrder([cami.id, 0, 1, 3, 4]);

        const tree = render(RoleReveal);
        expect(textOf(tree)).toContain("CAMI");
        act(() => tree.unmount());
    });

    it("se destapa con un solo toque", () => {
        // Antes había dos pasos: confirmar "soy yo" y después destapar. El
        // traspaso ya lo cierra el jugador anterior cuando pasa el celular.
        seedGame("reveal");
        forceRevealOrder([0, 1, 2, 3, 4]);
        const tree = render(RoleReveal);

        act(() => findByLabel(tree, "Revelar mi rol").props.onPress());

        expect(textOf(tree)).toContain("Esto te tocó");
        act(() => tree.unmount());
    });

    it("al Infiltrao le dice que es el Infiltrao", () => {
        // Antes leía "NO TENÉS", que dice lo que te falta pero no quién sos.
        seedGame("reveal");
        const impostor = useGameStore.getState().players.find((p) => p.role === "Impostor")!;
        forceRevealOrder([impostor.id, 0, 1, 2, 3]);
        const tree = render(RoleReveal);

        act(() => findByLabel(tree, "Revelar mi rol").props.onPress());

        expect(textOf(tree)).toContain("SOS EL INFILTRAO");
        expect(textOf(tree)).not.toContain("NO TENÉS");
        act(() => tree.unmount());
    });

    it("al del Pueblo le muestra la palabra", () => {
        seedGame("reveal");
        const civil = useGameStore.getState().players.find((p) => p.role === "Civil")!;
        forceRevealOrder([civil.id, 0, 1, 2, 3]);
        const tree = render(RoleReveal);

        act(() => findByLabel(tree, "Revelar mi rol").props.onPress());

        expect(textOf(tree)).toContain(civil.secretWord!.toUpperCase());
        expect(textOf(tree)).not.toContain("SOS EL INFILTRAO");
        act(() => tree.unmount());
    });

    it("con la carta tapada, el rol no está ni escondido en la pantalla", () => {
        // Las dos caras conviven para poder girar. Si la de atrás quedara
        // montada mientras la carta está tapada, un lector de pantalla la
        // leería igual y contaría el secreto solo.
        seedGame("reveal");
        forceRevealOrder([0, 1, 2, 3, 4]);
        const tree = render(RoleReveal);

        expect(textOf(tree)).not.toContain("Esto te tocó");
        act(() => tree.unmount());
    });

    it("ninguna cara de la carta usa backfaceVisibility", () => {
        // Es un caso de Android que costó un build entero: esa propiedad mira la
        // rotación *propia* de la vista y no la acumulada con la de sus padres.
        // La cara de atrás lleva su propio `rotateY: 180deg` para no salir en
        // espejo, así que Android la daba por dada vuelta y la escondía siempre:
        // al destapar la carta no se veía nada. El cambio de cara lo hace la
        // opacidad, que no depende de la plataforma.
        seedGame("reveal");
        forceRevealOrder([0, 1, 2, 3, 4]);
        const tree = render(RoleReveal);

        for (const id of ["reveal-cover", "reveal-role"]) {
            const face = tree.root.findAll((node) => node.props?.testID === id, { deep: false })[0];
            expect(face).toBeTruthy();
            expect(StyleSheet.flatten(face.props.style).backfaceVisibility).toBeUndefined();
        }
        act(() => tree.unmount());
    });

    it("vuelve a tapar la carta si la app pasa a segundo plano", () => {
        // Se bloquea la pantalla sola, o alguien toca el botón de inicio: al
        // volver, el rol quedaba a la vista de quien agarrara el teléfono.
        jest.useFakeTimers();
        seedGame("reveal");
        forceRevealOrder([0, 1, 2, 3, 4]);
        const tree = render(RoleReveal);

        act(() => findByLabel(tree, "Revelar mi rol").props.onPress());
        expect(textOf(tree)).toContain("Esto te tocó");

        act(() => backgroundTheApp());
        // La cara se desmonta recién cuando la carta terminó de cerrarse.
        act(() => jest.advanceTimersByTime(600));

        expect(textOf(tree)).not.toContain("Esto te tocó");
        expect(hasLabel(tree, "Revelar mi rol")).toBe(true);
        act(() => tree.unmount());
        jest.useRealTimers();
    });

    it("si ya estaba tapada, sigue tapada", () => {
        // No es que se atajen los dos casos por separado: con la carta tapada,
        // taparla otra vez no hace nada. Queda escrito para que el día que
        // vuelva a haber un paso intermedio no se lo lleve puesto.
        seedGame("reveal");
        forceRevealOrder([0, 1, 2, 3, 4]);
        const tree = render(RoleReveal);

        act(() => backgroundTheApp());

        expect(hasLabel(tree, "Revelar mi rol")).toBe(true);
        expect(textOf(tree)).not.toContain("Esto te tocó");
        act(() => tree.unmount());
    });
});

