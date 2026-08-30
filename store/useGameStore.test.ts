import { useGameStore } from "./useGameStore";
import { useDeckStore } from "./useDeckStore";
import { useSettingsStore } from "./useSettingsStore";
import { INITIAL_DECKS } from "../data/decks";
import { Deck, Player } from "../types/game";

jest.mock("@react-native-async-storage/async-storage", () => ({
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
}));

const testDeck: Deck = {
    id: "test",
    name: "Test",
    icon: "🧪",
    difficulty: "Medio",
    words: Array.from({ length: 30 }, (_, i) => ({ text: `palabra${i}`, family: true })),
};

/** Coloca los roles a mano para poder testear un escenario concreto. */
function forceRoles(roles: ("Civil" | "Impostor")[]) {
    const { players, secretWord } = useGameStore.getState();
    const forced: Player[] = players.map((p, i) => ({
        ...p,
        role: roles[i],
        secretWord: roles[i] === "Civil" ? secretWord : null,
    }));
    useGameStore.setState({ players: forced });
    return forced;
}

function newGame(playerCount: number, impostorCount: number, names?: string[]) {
    const store = useGameStore.getState();
    store.setDeck(testDeck);
    store.setPlayerCount(playerCount);
    store.setImpostorCount(impostorCount);
    store.setPlayerNames(names ?? Array.from({ length: playerCount }, (_, i) => `J${i + 1}`));
    return store.startGame();
}

beforeEach(() => {
    useGameStore.getState().stopTimer();
    useGameStore.setState({
        currentDeck: null,
        players: [],
        secretWord: null,
        gamePhase: "config",
        currentPlayerIndex: 0,
        roundNumber: 1,
        startingPlayerId: null,
        lastEliminatedId: null,
        lastGuessWasRight: null,
        winner: null,
        scores: [],
        gamesPlayed: 0,
        timerDurationTouched: false,
        impostorCountTouched: false,
    });
    useDeckStore.setState({ customDecks: [], usedWords: {} });
    useSettingsStore.setState({ familyMode: false });
});

afterEach(() => {
    useGameStore.getState().stopTimer();
});

// ============================================================ configuración

describe("configuración de la partida", () => {
    it("acota los infiltraos al bajar la cantidad de jugadores", () => {
        const store = useGameStore.getState();
        store.setPlayerCount(8);
        store.setImpostorCount(2);
        expect(useGameStore.getState().impostorCount).toBe(2);

        // Ésta era la combinación rota: 3 jugadores con 2 infiltraos.
        store.setPlayerCount(3);
        expect(useGameStore.getState().impostorCount).toBe(1);
    });

    it("ajusta la duración sugerida según los jugadores", () => {
        useGameStore.getState().setPlayerCount(3);
        const short = useGameStore.getState().timerDuration;
        useGameStore.getState().setPlayerCount(10);
        expect(useGameStore.getState().timerDuration).toBeGreaterThan(short);
    });

    it("no pisa la duración si el usuario la eligió a mano", () => {
        useGameStore.getState().setTimerDuration(180);
        useGameStore.getState().setPlayerCount(3);
        expect(useGameStore.getState().timerDuration).toBe(180);
    });

    it("sugiere dos infiltraos en mesas grandes", () => {
        // Diez jugadores con un solo infiltrado es una adivinanza a ciegas.
        useGameStore.getState().setPlayerCount(10);
        expect(useGameStore.getState().impostorCount).toBe(2);

        useGameStore.getState().setPlayerCount(5);
        expect(useGameStore.getState().impostorCount).toBe(1);
    });

    it("no pisa la cantidad de infiltraos si el usuario la eligió a mano", () => {
        useGameStore.getState().setPlayerCount(8);
        useGameStore.getState().setImpostorCount(1);
        useGameStore.getState().setPlayerCount(10);
        expect(useGameStore.getState().impostorCount).toBe(1);
    });

    it("no arranca sin mazo", () => {
        useGameStore.getState().setPlayerCount(5);
        expect(useGameStore.getState().startGame()).toBe(false);
    });
});

// =================================================================== reparto

describe("reparto", () => {
    it("arranca la partida y pasa a la fase de revelación", () => {
        expect(newGame(5, 1)).toBe(true);
        const s = useGameStore.getState();
        expect(s.gamePhase).toBe("reveal");
        expect(s.players).toHaveLength(5);
        expect(s.secretWord).toBeTruthy();
        expect(s.currentPlayerIndex).toBe(0);
        expect(s.roundNumber).toBe(1);
    });

    it("el que abre el debate casi nunca es infiltrado", () => {
        let impostorOpens = 0;
        const runs = 600;
        for (let i = 0; i < runs; i++) {
            newGame(6, 1);
            const s = useGameStore.getState();
            const starter = s.players.find((p) => p.id === s.startingPlayerId);
            if (starter?.role === "Impostor") impostorOpens++;
        }
        // Sin sesgo sería 16,7%; con el sesgo, cerca del 6%.
        expect(impostorOpens / runs).toBeLessThan(0.13);
    });

    it("evita que le toque infiltrado al mismo dos veces seguidas, atravesando resetGame", () => {
        // El sesgo leía los roles de `players`, que `resetGame` limpia, así que
        // en el flujo real —donde "otra partida" pasa por resetGame— no se
        // aplicaba nunca. Por eso el test tiene que cruzar el reset.
        let repeats = 0;
        const runs = 400;

        for (let i = 0; i < runs; i++) {
            useGameStore.setState({ lastImpostorIds: [], scores: [], gamesPlayed: 0 });
            newGame(4, 1);
            const first = useGameStore.getState().players.find((p) => p.role === "Impostor")!.id;

            useGameStore.getState().resetGame();
            newGame(4, 1);
            const second = useGameStore.getState().players.find((p) => p.role === "Impostor")!.id;

            if (first === second) repeats++;
        }

        // Sin sesgo sería 25%. Con el desempate a dos barajadas, cerca del 6%.
        expect(repeats / runs).toBeLessThan(0.16);
        // Pero nunca cero: excluirlo del todo sería información explotable.
        expect(repeats).toBeGreaterThan(0);
    });

    it("no repite la palabra en partidas seguidas del mismo mazo", () => {
        const seen = new Set<string>();
        for (let i = 0; i < 25; i++) {
            newGame(4, 1);
            const word = useGameStore.getState().secretWord!;
            expect(seen.has(word)).toBe(false);
            seen.add(word);
        }
    });

    it("reinicia el ciclo cuando se agota el mazo en vez de fallar", () => {
        const small: Deck = {
            ...testDeck,
            id: "chico",
            words: [
                { text: "uno", family: true },
                { text: "dos", family: true },
            ],
        };
        useGameStore.getState().setDeck(small);
        useGameStore.getState().setPlayerCount(4);
        for (let i = 0; i < 6; i++) {
            expect(useGameStore.getState().startGame()).toBe(true);
        }
    });

    it("el modo familiar saca las palabras marcadas", () => {
        const mixed: Deck = {
            ...testDeck,
            id: "mixto",
            words: [
                { text: "apta", family: true },
                { text: "subida", family: false },
            ],
        };
        useSettingsStore.setState({ familyMode: true });
        useGameStore.getState().setDeck(mixed);
        useGameStore.getState().setPlayerCount(4);
        for (let i = 0; i < 10; i++) {
            useGameStore.getState().startGame();
            expect(useGameStore.getState().secretWord).toBe("apta");
        }
    });

    it("el Mix incluye los mazos propios", () => {
        // Antes el store aceptaba `customDecks` pero la pantalla lo llamaba sin
        // pasarlos, así que las palabras propias nunca salían del Mix.
        //
        // El mazo propio es grande a propósito: con una sola palabra contra las
        // ~600 de los mazos base, el test sería una moneda al aire. Así, la
        // chance de que 60 sorteos no toquen ninguna es del orden de 1e-9.
        const mine: Deck = {
            ...testDeck,
            id: "mio",
            isCustom: true,
            words: Array.from({ length: 300 }, (_, i) => ({ text: `propia${i}`, family: true })),
        };
        useDeckStore.setState({ customDecks: [mine], usedWords: {} });
        useGameStore.getState().setDeck(INITIAL_DECKS.find((d) => d.id === "deck_mix")!);
        useGameStore.getState().setPlayerCount(4);

        let fromMine = 0;
        for (let i = 0; i < 60; i++) {
            useGameStore.getState().startGame();
            if (useGameStore.getState().secretWord?.startsWith("propia")) fromMine++;
        }
        expect(fromMine).toBeGreaterThan(0);
    });

    it("el Mix ignora los mazos propios si el Modo Familiar los filtra", () => {
        const mine: Deck = {
            ...testDeck,
            id: "mio",
            isCustom: true,
            words: Array.from({ length: 300 }, (_, i) => ({ text: `propia${i}`, family: false })),
        };
        useSettingsStore.setState({ familyMode: true });
        useDeckStore.setState({ customDecks: [mine], usedWords: {} });
        useGameStore.getState().setDeck(INITIAL_DECKS.find((d) => d.id === "deck_mix")!);
        useGameStore.getState().setPlayerCount(4);

        for (let i = 0; i < 60; i++) {
            useGameStore.getState().startGame();
            expect(useGameStore.getState().secretWord?.startsWith("propia")).toBe(false);
        }
    });
});

// ============================================================ ciclo completo

describe("orden en que se lee el rol", () => {
    it("recorre a todos los jugadores una sola vez", () => {
        newGame(8, 2);
        const { revealOrder, players } = useGameStore.getState();
        expect([...revealOrder].sort((a, b) => a - b)).toEqual(players.map((p) => p.id).sort((a, b) => a - b));
    });

    it("no sigue el orden en que se cargaron los nombres", () => {
        // El teléfono va girando por la mesa, así que si el orden fuera el de la
        // lista, el primero en leer sería siempre el primero que se anotó — y
        // con eso, quién arranca la ronda de pistas deja de ser sorpresa.
        //
        // Se prueba muchas veces porque una permutación al azar puede salir
        // igual a la original: con 8 jugadores eso pasa una vez cada 40.320, y
        // pedir que *alguna* de 40 partidas mezcle vuelve el fallo imposible en
        // la práctica si el barajado funciona.
        const orders = Array.from({ length: 40 }, () => {
            newGame(8, 2);
            return useGameStore.getState().revealOrder.join(",");
        });
        const identity = useGameStore.getState().players.map((p) => p.id).sort((a, b) => a - b).join(",");
        expect(orders.some((order) => order !== identity)).toBe(true);
    });

    it("baraja de nuevo en cada partida", () => {
        const orders = new Set(
            Array.from({ length: 40 }, () => {
                newGame(8, 2);
                return useGameStore.getState().revealOrder.join(",");
            })
        );
        expect(orders.size).toBeGreaterThan(1);
    });

    it("queda vacío al abandonar, para no filtrar nada a la pantalla siguiente", () => {
        newGame(6, 1);
        useGameStore.getState().resetGame();
        expect(useGameStore.getState().revealOrder).toEqual([]);
    });
});

describe("ciclo de la partida", () => {
    it("una partida de 5 con 1 infiltrao: el Pueblo lo caza", () => {
        newGame(5, 1);
        const players = forceRoles(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
        useGameStore.setState({ gamePhase: "playing" });

        const outcome = useGameStore.getState().castVote(4);
        expect(outcome.kind).toBe("guess");
        expect(useGameStore.getState().gamePhase).toBe("guess");

        // Erra la palabra, así que gana el Pueblo.
        useGameStore.getState().submitGuess("cualquiera");
        const s = useGameStore.getState();
        expect(s.gamePhase).toBe("result");
        expect(s.winner).toBe("Civiles");
        expect(players).toHaveLength(5);
    });

    it("el infiltrao acierta la palabra y roba la partida", () => {
        newGame(5, 1);
        forceRoles(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
        useGameStore.setState({ gamePhase: "playing" });

        const secret = useGameStore.getState().secretWord!;
        useGameStore.getState().castVote(4);
        const correct = useGameStore.getState().submitGuess(secret.toUpperCase());

        expect(correct).toBe(true);
        expect(useGameStore.getState().winner).toBe("Impostor");
        expect(useGameStore.getState().lastGuessWasRight).toBe(true);
    });

    it("votar a un civil continúa la partida en vez de terminarla", () => {
        newGame(6, 1);
        forceRoles(["Civil", "Civil", "Civil", "Civil", "Civil", "Impostor"]);
        useGameStore.setState({ gamePhase: "playing" });

        const outcome = useGameStore.getState().castVote(0);
        expect(outcome.kind).toBe("continue");
        expect(useGameStore.getState().gamePhase).toBe("elimination");
        expect(useGameStore.getState().winner).toBeNull();

        useGameStore.getState().nextRound();
        const s = useGameStore.getState();
        expect(s.roundNumber).toBe(2);
        expect(s.gamePhase).toBe("starting");
        expect(s.players.filter((p) => !p.eliminated)).toHaveLength(5);
    });

    it("con 2 infiltraos hacen falta dos rondas para que gane el Pueblo", () => {
        // Éste es exactamente el bug original: antes votar a uno solo ya
        // declaraba ganador al Pueblo con el otro todavía sentado en la mesa.
        newGame(8, 2);
        forceRoles(["Civil", "Civil", "Civil", "Civil", "Civil", "Civil", "Impostor", "Impostor"]);
        useGameStore.setState({ gamePhase: "playing" });

        useGameStore.getState().castVote(6);
        useGameStore.getState().submitGuess("mal");
        expect(useGameStore.getState().winner).toBeNull();
        expect(useGameStore.getState().gamePhase).toBe("elimination");

        useGameStore.getState().nextRound();
        useGameStore.setState({ gamePhase: "playing" });

        useGameStore.getState().castVote(7);
        useGameStore.getState().submitGuess("mal");
        expect(useGameStore.getState().winner).toBe("Civiles");
    });

    it("los infiltraos ganan al igualar en número al Pueblo", () => {
        newGame(5, 1);
        forceRoles(["Civil", "Civil", "Impostor", "Civil", "Civil"]);
        useGameStore.setState({ gamePhase: "playing" });

        // Van cayendo civiles hasta que quedan 1 contra 1.
        useGameStore.getState().castVote(0);
        useGameStore.getState().nextRound();
        useGameStore.getState().castVote(1);
        useGameStore.getState().nextRound();
        const outcome = useGameStore.getState().castVote(3);

        expect(outcome.kind).toBe("win");
        expect(useGameStore.getState().winner).toBe("Impostor");
    });

    it("el que abre cada ronda nueva sale de los que siguen en la mesa", () => {
        for (let i = 0; i < 200; i++) {
            newGame(6, 1);
            forceRoles(["Civil", "Civil", "Civil", "Civil", "Civil", "Impostor"]);
            useGameStore.setState({ gamePhase: "playing" });

            useGameStore.getState().castVote(0);
            useGameStore.getState().nextRound();

            const s = useGameStore.getState();
            const starter = s.players.find((p) => p.id === s.startingPlayerId);
            expect(starter?.eliminated).toBe(false);
            expect(starter?.id).not.toBe(0);
        }
    });
});

// ================================================================= marcador

describe("marcador de la sesión", () => {
    it("le da el punto al bando que ganó", () => {
        newGame(5, 1, ["Ana", "Beto", "Cami", "Dani", "Edu"]);
        forceRoles(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
        useGameStore.setState({ gamePhase: "playing" });

        useGameStore.getState().castVote(4);
        useGameStore.getState().submitGuess("mal");

        const { scores, gamesPlayed } = useGameStore.getState();
        expect(gamesPlayed).toBe(1);
        expect(scores.find((s) => s.name === "Ana")?.points).toBe(1);
        expect(scores.find((s) => s.name === "Edu")?.points).toBe(0);
    });

    it("acumula entre partidas y sobrevive al reset", () => {
        for (let round = 0; round < 2; round++) {
            newGame(5, 1, ["Ana", "Beto", "Cami", "Dani", "Edu"]);
            forceRoles(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
            useGameStore.setState({ gamePhase: "playing" });
            useGameStore.getState().castVote(4);
            useGameStore.getState().submitGuess("mal");
            useGameStore.getState().resetGame();
        }
        const { scores, gamesPlayed } = useGameStore.getState();
        expect(gamesPlayed).toBe(2);
        expect(scores.find((s) => s.name === "Ana")?.points).toBe(2);
    });

    it("resetSession borra el marcador", () => {
        newGame(5, 1);
        forceRoles(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
        useGameStore.setState({ gamePhase: "playing" });
        useGameStore.getState().castVote(4);
        useGameStore.getState().submitGuess("mal");

        useGameStore.getState().resetSession();
        expect(useGameStore.getState().scores).toEqual([]);
        expect(useGameStore.getState().gamesPlayed).toBe(0);
    });
});

// ================================================================ cronómetro

describe("cronómetro", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => {
        useGameStore.getState().stopTimer();
        jest.useRealTimers();
    });

    it("cuenta contra una hora de fin y llega a cero", () => {
        newGame(5, 1);
        useGameStore.getState().setTimerDuration(60);
        useGameStore.getState().beginRound();

        expect(useGameStore.getState().timerSeconds).toBe(60);
        expect(useGameStore.getState().timerRunning).toBe(true);

        jest.advanceTimersByTime(30_000);
        expect(useGameStore.getState().timerSeconds).toBe(30);

        jest.advanceTimersByTime(30_000);
        expect(useGameStore.getState().timerSeconds).toBe(0);
        expect(useGameStore.getState().timerRunning).toBe(false);
    });

    it("no acelera por más veces que se arranque", () => {
        // Éste es el bug que rompía la segunda partida: cada pantalla de ronda
        // montada dejaba su propio intervalo, así que el reloj bajaba al doble.
        newGame(5, 1);
        useGameStore.getState().setTimerDuration(60);

        useGameStore.getState().beginRound();
        useGameStore.getState().beginRound();
        useGameStore.getState().beginRound();

        jest.advanceTimersByTime(10_000);
        expect(useGameStore.getState().timerSeconds).toBe(50);
    });

    it("deja un solo intervalo vivo aunque se arranque varias veces", () => {
        // El test de arriba no alcanza: como el reloj cuenta contra una hora de
        // fin, varios intervalos calculan el mismo valor y el resultado sale
        // bien igual. Lo que hay que verificar es que no se filtren.
        newGame(5, 1);
        useGameStore.getState().beginRound();
        const one = jest.getTimerCount();

        useGameStore.getState().beginRound();
        useGameStore.getState().beginRound();
        expect(jest.getTimerCount()).toBe(one);

        useGameStore.getState().stopTimer();
        expect(jest.getTimerCount()).toBe(0);
    });

    it("no baja de cero por más que pase el tiempo", () => {
        newGame(5, 1);
        useGameStore.getState().setTimerDuration(60);
        useGameStore.getState().beginRound();

        jest.advanceTimersByTime(300_000);
        expect(useGameStore.getState().timerSeconds).toBe(0);
    });

    it("se frena al votar", () => {
        newGame(5, 1);
        forceRoles(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
        useGameStore.getState().beginRound();
        expect(useGameStore.getState().timerRunning).toBe(true);

        useGameStore.getState().castVote(0);
        expect(useGameStore.getState().timerRunning).toBe(false);
    });

    it("resetGame lo frena y lo deja listo para la próxima", () => {
        newGame(5, 1);
        useGameStore.getState().setTimerDuration(90);
        useGameStore.getState().beginRound();
        jest.advanceTimersByTime(20_000);

        useGameStore.getState().resetGame();
        const s = useGameStore.getState();
        expect(s.timerRunning).toBe(false);
        expect(s.timerSeconds).toBe(90);
        expect(s.gamePhase).toBe("config");
    });
});

// =============================================================== nueva partida

describe("empezar de nuevo", () => {
    it("conserva los nombres entre partidas", () => {
        newGame(5, 1, ["Ana", "Beto", "Cami", "Dani", "Edu"]);
        useGameStore.getState().resetGame();
        expect(useGameStore.getState().playerNames).toEqual(["Ana", "Beto", "Cami", "Dani", "Edu"]);
    });

    it("limpia el tablero pero deja lista la configuración", () => {
        newGame(5, 1);
        useGameStore.getState().resetGame();
        const s = useGameStore.getState();
        expect(s.players).toEqual([]);
        expect(s.winner).toBeNull();
        expect(s.secretWord).toBeNull();
        expect(s.currentDeck).not.toBeNull();
        expect(s.playerCount).toBe(5);
    });
});

describe("mazos propios y modo familiar", () => {
    it("un mazo propio marcado como no apto no sale con el filtro activo", () => {
        // El creador marcaba `family: true` en cada palabra sin ofrecer forma de
        // decidirlo, así que el switch no filtraba nada de los mazos propios.
        const mine: Deck = {
            id: "mio",
            name: "Interno",
            icon: "🎯",
            difficulty: "Medio",
            isCustom: true,
            words: Array.from({ length: 10 }, (_, i) => ({ text: `interna${i}`, family: false })),
        };
        useDeckStore.setState({ customDecks: [mine], usedWords: {} });
        useSettingsStore.setState({ familyMode: true });

        useGameStore.getState().setDeck(mine);
        useGameStore.getState().setPlayerCount(4);
        // Sin palabras aptas no hay partida posible, y eso es correcto: es
        // preferible no arrancar a romper la promesa del switch.
        expect(useGameStore.getState().startGame()).toBe(false);

        useSettingsStore.setState({ familyMode: false });
        expect(useGameStore.getState().startGame()).toBe(true);
    });
});
