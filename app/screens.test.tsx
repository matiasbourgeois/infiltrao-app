import React from "react";
import renderer, { act } from "react-test-renderer";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useGameStore } from "../store/useGameStore";
import { useDeckStore } from "../store/useDeckStore";
import { INITIAL_DECKS } from "../data/decks";
import { GamePhase } from "../types/game";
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

function render(Component: React.ComponentType) {
    let tree: renderer.ReactTestRenderer | undefined;
    act(() => {
        tree = renderer.create(
            React.createElement(
                SafeAreaProvider,
                { initialMetrics: METRICS },
                React.createElement(Component)
            )
        );
    });
    return tree!;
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

/**
 * Verifica que la pantalla haya puesto algo adentro del provider.
 *
 * `toJSON()` no sirve para esto: devuelve el `SafeAreaProvider` del propio
 * test, que existe siempre. Con esa aserción, una pantalla que renderiza
 * `null` —porque su guarda de fase rebota, por ejemplo— pasaba el test igual.
 */
function expectRendered(tree: renderer.ReactTestRenderer) {
    const root = tree.toJSON() as renderer.ReactTestRendererJSON;
    expect(root).toBeTruthy();
    expect(root.children).not.toBeNull();
    act(() => tree.unmount());
}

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

        // El árbol es el provider del test; lo que importa es que la pantalla
        // no haya puesto nada adentro.
        const root = tree.toJSON() as renderer.ReactTestRendererJSON;
        expect(root.children).toBeNull();

        // Con stack por detrás hay que desarmarlo entero: un `replace` desde una
        // ruta de juego reemplaza sólo la de arriba y deja [index, index], así
        // que el botón de atrás llevaría de la home a la home.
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
        mockRouter.canGoBack.mockReturnValue(true);
    });
});
