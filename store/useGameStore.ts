import { create } from "zustand";
import { Deck, GamePhase, Player, VoteOutcome, Winner } from "../types/game";
import { INITIAL_DECKS } from "../data/decks";
import {
    applyVote,
    buildWordPool,
    clampImpostors,
    dealRoles,
    pickSecretWord,
    pickStartingPlayer,
    recommendedDuration,
    recommendedImpostors,
    resolveGuess,
    shuffle,
} from "../game/engine";
import { useDeckStore } from "./useDeckStore";
import { useSettingsStore } from "./useSettingsStore";

export interface SessionScore {
    name: string;
    points: number;
}

interface GameState {
    // --- configuración ---
    currentDeck: Deck | null;
    playerCount: number;
    impostorCount: number;
    playerNames: string[];
    timerDuration: number;
    /** El usuario eligió una duración a mano y no queremos pisársela. */
    timerDurationTouched: boolean;
    /** Ídem para la cantidad de infiltraos. */
    impostorCountTouched: boolean;

    // --- partida en curso ---
    players: Player[];
    /**
     * En qué orden se van pasando el celular para mirar la carta.
     *
     * Es azar aparte del reparto de roles. Si se revelara en el orden en que se
     * cargaron los nombres, la vuelta sería siempre la misma y el primero de la
     * lista arrancaría siempre; encima, quien cargó los nombres sabe de memoria
     * a quién le toca cada turno.
     */
    revealOrder: number[];
    secretWord: string | null;
    gamePhase: GamePhase;
    currentPlayerIndex: number;
    roundNumber: number;
    startingPlayerId: number | null;
    lastEliminatedId: number | null;
    lastGuessWasRight: boolean | null;
    winner: Winner | null;

    // --- cronómetro ---
    timerSeconds: number;
    timerEndsAt: number | null;
    timerRunning: boolean;

    // --- sesión ---
    scores: SessionScore[];
    gamesPlayed: number;
    /**
     * Quiénes fueron infiltrados en la partida anterior.
     *
     * Vive en la capa de sesión y no en la de partida a propósito: `resetGame`
     * limpia `players`, así que leer de ahí hacía que el sesgo anti-repetición
     * nunca se aplicara en el flujo real.
     */
    lastImpostorIds: number[];

    // --- acciones de configuración ---
    setDeck: (deck: Deck) => void;
    setPlayerCount: (count: number) => void;
    setImpostorCount: (count: number) => void;
    setPlayerNames: (names: string[]) => void;
    setTimerDuration: (duration: number) => void;

    // --- acciones de partida ---
    startGame: () => boolean;
    nextPlayer: () => void;
    beginRound: () => void;
    castVote: (playerId: number) => VoteOutcome;
    submitGuess: (guess: string) => boolean;
    nextRound: () => void;
    resetGame: () => void;
    resetSession: () => void;

    // --- cronómetro ---
    startTimer: () => void;
    stopTimer: () => void;
}

/**
 * El intervalo vive a nivel de módulo, no dentro de un componente.
 *
 * Antes lo tenía la pantalla de ronda, y como el stack de navegación nunca
 * desmonta las pantallas de abajo, cada partida dejaba un intervalo más vivo:
 * en la segunda partida el reloj bajaba al doble de velocidad. Con un único
 * dueño eso no puede volver a pasar por más veces que se monte la pantalla.
 */
let tickHandle: ReturnType<typeof setInterval> | null = null;

/** Nombres por defecto cuando el usuario no completó ninguno. */
const namesFor = (count: number, names: string[]) =>
    Array.from({ length: count }, (_, i) => names[i] ?? "");

export const useGameStore = create<GameState>((set, get) => ({
    currentDeck: null,
    playerCount: 5,
    impostorCount: recommendedImpostors(5),
    playerNames: [],
    timerDuration: recommendedDuration(5),
    timerDurationTouched: false,
    impostorCountTouched: false,

    players: [],
    revealOrder: [],
    secretWord: null,
    gamePhase: "config",
    currentPlayerIndex: 0,
    roundNumber: 1,
    startingPlayerId: null,
    lastEliminatedId: null,
    lastGuessWasRight: null,
    winner: null,

    timerSeconds: recommendedDuration(5),
    timerEndsAt: null,
    timerRunning: false,

    scores: [],
    gamesPlayed: 0,
    lastImpostorIds: [],

    setDeck: (deck) => set({ currentDeck: deck }),

    setPlayerCount: (count) =>
        set((state) => ({
            playerCount: count,
            // Los dos selectores eran independientes, así que se podía armar una
            // mesa de 3 con 2 infiltraos: dos mentirosos contra un solo civil.
            //
            // Si el usuario no tocó la cantidad, seguimos la sugerencia: una
            // mesa de 10 con un solo infiltrado es una adivinanza a ciegas.
            impostorCount: state.impostorCountTouched
                ? clampImpostors(count, state.impostorCount)
                : clampImpostors(count, recommendedImpostors(count)),
            playerNames: namesFor(count, state.playerNames),
            timerDuration: state.timerDurationTouched ? state.timerDuration : recommendedDuration(count),
        })),

    setImpostorCount: (count) =>
        set((state) => ({
            impostorCount: clampImpostors(state.playerCount, count),
            impostorCountTouched: true,
        })),

    setPlayerNames: (names) => set({ playerNames: names }),

    setTimerDuration: (duration) => set({ timerDuration: duration, timerDurationTouched: true }),

    startGame: () => {
        const { currentDeck, playerCount, impostorCount, playerNames, lastImpostorIds } = get();
        if (!currentDeck) return false;

        const { customDecks, markWordUsed, usedWordsFor } = useDeckStore.getState();
        const { familyMode } = useSettingsStore.getState();

        const pool = buildWordPool({
            deck: currentDeck,
            // El Mix acepta los mazos propios: antes el store tenía el soporte
            // escrito pero la pantalla lo llamaba sin pasarlos.
            allDecks: [...INITIAL_DECKS, ...customDecks],
            familyMode,
            usedWords: usedWordsFor(currentDeck.id),
        });

        const secret = pickSecretWord(pool);
        if (!secret) return false;

        const players = dealRoles({
            playerCount,
            impostorCount,
            playerNames,
            secretWord: secret.text,
            recentImpostorIds: lastImpostorIds,
        });

        markWordUsed(currentDeck.id, secret.text);

        set({
            players,
            revealOrder: shuffle(players.map((p) => p.id)),
            lastImpostorIds: players.filter((p) => p.role === "Impostor").map((p) => p.id),
            secretWord: secret.text,
            gamePhase: "reveal",
            currentPlayerIndex: 0,
            roundNumber: 1,
            startingPlayerId: pickStartingPlayer(players)?.id ?? null,
            lastEliminatedId: null,
            lastGuessWasRight: null,
            winner: null,
        });
        return true;
    },

    nextPlayer: () =>
        set((state) => ({
            currentPlayerIndex: Math.min(state.currentPlayerIndex + 1, state.players.length - 1),
        })),

    beginRound: () => {
        set({ gamePhase: "playing" });
        get().startTimer();
    },

    castVote: (playerId) => {
        get().stopTimer();
        const { players } = get();
        const { players: next, outcome } = applyVote(players, playerId);

        set({
            players: next,
            lastEliminatedId: playerId,
            lastGuessWasRight: null,
        });

        if (outcome.kind === "win") {
            set({ gamePhase: "result", winner: outcome.winner });
            registerWin(set, get, outcome.winner, next);
        } else if (outcome.kind === "guess") {
            set({ gamePhase: "guess" });
        } else {
            set({ gamePhase: "elimination" });
        }

        return outcome;
    },

    submitGuess: (guess) => {
        const { players, secretWord } = get();
        const { correct, winner } = resolveGuess(players, secretWord ?? "", guess);

        set({ lastGuessWasRight: correct });

        if (winner) {
            set({ gamePhase: "result", winner });
            registerWin(set, get, winner, players);
        } else {
            set({ gamePhase: "elimination" });
        }
        return correct;
    },

    nextRound: () => {
        const { players, roundNumber } = get();
        set({
            roundNumber: roundNumber + 1,
            gamePhase: "starting",
            startingPlayerId: pickStartingPlayer(players)?.id ?? null,
            lastEliminatedId: null,
            lastGuessWasRight: null,
        });
    },

    resetGame: () => {
        get().stopTimer();
        set((state) => ({
            players: [],
            revealOrder: [],
            secretWord: null,
            gamePhase: "config",
            currentPlayerIndex: 0,
            roundNumber: 1,
            startingPlayerId: null,
            lastEliminatedId: null,
            lastGuessWasRight: null,
            winner: null,
            timerSeconds: state.timerDuration,
            timerEndsAt: null,
            timerRunning: false,
        }));
    },

    resetSession: () => set({ scores: [], gamesPlayed: 0, lastImpostorIds: [] }),

    /**
     * Arranca el reloj guardando la hora de fin en vez de contar ticks.
     *
     * Contando ticks el error se acumula siempre para el mismo lado —el efecto
     * se re-armaba después de cada render— y además el reloj se congelaba si
     * bloqueabas la pantalla. Con una hora de fin absoluta, ninguna de las dos
     * cosas puede pasar.
     */
    startTimer: () => {
        const { timerDuration } = get();
        const endsAt = Date.now() + timerDuration * 1000;

        if (tickHandle) clearInterval(tickHandle);
        set({ timerEndsAt: endsAt, timerSeconds: timerDuration, timerRunning: true });

        tickHandle = setInterval(() => {
            const { timerEndsAt, timerSeconds } = get();
            if (timerEndsAt === null) return;

            // `ceil` y no `round`: con `round`, el reloj llegaba a 0:00 medio
            // segundo antes de que se acabara el tiempo.
            const remaining = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
            // Sólo escribimos cuando el número mostrado cambia: escribir en cada
            // tick notifica a todos los suscriptores del store aunque nada cambie.
            if (remaining !== timerSeconds) set({ timerSeconds: remaining });
            if (remaining === 0) get().stopTimer();
        }, 250);
    },

    stopTimer: () => {
        if (tickHandle) {
            clearInterval(tickHandle);
            tickHandle = null;
        }
        set({ timerRunning: false });
    },
}));

/** Suma el punto de la partida al marcador de la sesión. */
function registerWin(
    set: (partial: Partial<GameState>) => void,
    get: () => GameState,
    winner: Winner,
    players: Player[]
) {
    const { scores, gamesPlayed } = get();
    const next = new Map(scores.map((s) => [s.name, s.points]));

    for (const player of players) {
        const won = winner === "Civiles" ? player.role === "Civil" : player.role === "Impostor";
        next.set(player.name, (next.get(player.name) ?? 0) + (won ? 1 : 0));
    }

    set({
        scores: [...next.entries()].map(([name, points]) => ({ name, points })),
        gamesPlayed: gamesPlayed + 1,
    });
}
