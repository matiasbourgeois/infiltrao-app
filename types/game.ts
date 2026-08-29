export type Difficulty = "Fácil" | "Medio" | "Difícil";

/**
 * Una palabra del mazo.
 *
 * `family` marca si puede salir con el Modo Familiar activo.
 * `cluster` agrupa palabras que se cluean con las mismas pistas ("mentiroso"
 * sirve para Chanta, Gil y Chamuyero por igual). El sorteo lo usa para evitar
 * elegir una palabra de un grupo sobrerrepresentado, que es lo que le regala
 * la ronda al infiltrado.
 */
export interface Word {
    text: string;
    family: boolean;
    cluster?: string;
}

export interface Deck {
    id: string;
    name: string;
    icon: string;
    difficulty: Difficulty;
    words: Word[];
    /** Mazos que sólo funcionan si toda la mesa comparte un contexto. */
    audience?: string;
    isCustom?: boolean;
}

export type PlayerRole = "Civil" | "Impostor";

export interface Player {
    id: number;
    name: string;
    role: PlayerRole;
    secretWord: string | null;
    eliminated: boolean;
}

export type Winner = "Civiles" | "Impostor";

export type GamePhase =
    | "config"
    | "reveal"
    | "starting"
    | "playing"
    | "voting"
    | "elimination"
    | "guess"
    | "result";

/** Cómo terminó una votación. */
export type VoteOutcome =
    | { kind: "continue"; eliminated: Player }
    | { kind: "guess"; eliminated: Player }
    | { kind: "win"; eliminated: Player; winner: Winner };
