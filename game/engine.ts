import { Deck, Player, PlayerRole, VoteOutcome, Winner, Word } from "../types/game";
import { MIX_DECK_ID } from "../data/decks";

/**
 * Reglas del juego, como funciones puras.
 *
 * Todo lo que decide una partida vive acá y no toca React, el store ni la
 * navegación, así que se puede testear de verdad. El azar entra siempre por
 * el parámetro `rng`, lo que hace que los tests sean deterministas.
 */

export type Rng = () => number;

export const defaultRng: Rng = Math.random;

/** Fisher-Yates. Devuelve un array nuevo; no muta la entrada. */
export function shuffle<T>(items: readonly T[], rng: Rng = defaultRng): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

export function pick<T>(items: readonly T[], rng: Rng = defaultRng): T | undefined {
    if (items.length === 0) return undefined;
    return items[Math.floor(rng() * items.length)];
}

// ---------------------------------------------------------------- jugadores

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;

/**
 * Cuántos infiltraos tolera una mesa.
 *
 * El límite es que nunca lleguen a un tercio: con más, los civiles pierden la
 * mayoría necesaria para votarlos y la partida deja de tener sentido.
 */
export function maxImpostorsFor(playerCount: number): number {
    return Math.max(1, Math.floor((playerCount - 1) / 3));
}

export function clampImpostors(playerCount: number, impostorCount: number): number {
    return Math.min(Math.max(1, impostorCount), maxImpostorsFor(playerCount));
}

/** Con mesas grandes, dos infiltraos hacen el juego mucho más interesante. */
export function recommendedImpostors(playerCount: number): number {
    return playerCount >= 8 ? 2 : 1;
}

/** Las duraciones que ofrece la pantalla de configuración. */
export const DURATION_OPTIONS = [60, 90, 120, 150, 180, 240] as const;

/**
 * Duración de la ronda según cuánta gente tiene que hablar.
 *
 * Dos minutos fijos daban 12 segundos por cabeza en una mesa de 10 y 40 en una
 * de 3. Unos 20 segundos por jugador es lo que hace que todos alcancen a decir
 * su palabra sin que sobre tiempo muerto.
 *
 * El resultado se ajusta a una de las opciones ofrecidas: si no, con 7, 8 o 10
 * jugadores la sugerencia no coincidía con ningún chip y la fila entera se veía
 * sin nada seleccionado.
 */
export function recommendedDuration(playerCount: number): number {
    const raw = playerCount * 20;
    return DURATION_OPTIONS.reduce((best, option) =>
        Math.abs(option - raw) < Math.abs(best - raw) ? option : best
    );
}

// ------------------------------------------------------------------ palabras

/** Aplana un mazo a la lista de palabras jugables según los ajustes. */
export function playableWords(deck: Deck, familyMode: boolean): Word[] {
    return familyMode ? deck.words.filter((w) => w.family) : [...deck.words];
}

export interface WordPoolOptions {
    deck: Deck;
    /** Todos los mazos disponibles, para cuando el elegido es el Mix. */
    allDecks: Deck[];
    familyMode: boolean;
    /** Palabras ya usadas en esta sesión, para no repetir. */
    usedWords?: readonly string[];
}

/**
 * Construye el pool del sorteo.
 *
 * Si al excluir las ya usadas no queda nada, se reinicia el ciclo en vez de
 * devolver un pool vacío: es preferible repetir a quedarse sin partida.
 */
export function buildWordPool({ deck, allDecks, familyMode, usedWords = [] }: WordPoolOptions): Word[] {
    const source =
        deck.id === MIX_DECK_ID
            ? allDecks
                  .filter((d) => d.id !== MIX_DECK_ID)
                  // Los mazos que sólo funcionan si toda la mesa comparte un
                  // contexto quedan afuera del Mix: ahí no hay forma de avisar,
                  // y al que no reconoce la palabra lo votan por dar una pista
                  // mala.
                  .filter((d) => !d.audience)
                  .flatMap((d) => playableWords(d, familyMode))
            : playableWords(deck, familyMode);

    // El Mix junta mazos que comparten palabras (Fernet está en Barrio y en
    // Córdoba). Sin deduplicar, esas salen al doble de frecuencia que el resto.
    //
    // Cuando la misma palabra aparece en dos mazos, nos quedamos con la que
    // tenga grupo semántico: si no, el Mix —que es el mazo por defecto— pierde
    // justamente el balanceo que evita que salgan siempre palabras del mismo
    // grupo, según qué mazo venga primero en la lista.
    const unique = new Map<string, Word>();
    for (const word of source) {
        const key = word.text.toLowerCase();
        const seen = unique.get(key);
        if (!seen || (!seen.cluster && word.cluster)) unique.set(key, word);
    }
    const all = [...unique.values()];

    const used = new Set(usedWords.map((w) => w.toLowerCase()));
    const fresh = all.filter((w) => !used.has(w.text.toLowerCase()));
    return fresh.length > 0 ? fresh : all;
}

/**
 * Elige la palabra secreta evitando los grupos semánticos saturados.
 *
 * Si un mazo tiene siete partes del cuerpo, sacar siempre una de ese grupo hace
 * que "órgano" sea una pista válida para media baraja y el infiltrado no
 * necesite saber nada. Preferimos los grupos menos representados.
 */
export function pickSecretWord(pool: readonly Word[], rng: Rng = defaultRng): Word | undefined {
    if (pool.length === 0) return undefined;

    const sizes = new Map<string, number>();
    for (const word of pool) {
        if (!word.cluster) continue;
        sizes.set(word.cluster, (sizes.get(word.cluster) ?? 0) + 1);
    }
    if (sizes.size === 0) return pick(pool, rng);

    // Peso inversamente proporcional al tamaño del grupo. Las palabras sin
    // grupo cuentan como grupo de uno, que es lo que efectivamente son.
    const weights = pool.map((w) => 1 / (w.cluster ? sizes.get(w.cluster)! : 1));
    const total = weights.reduce((a, b) => a + b, 0);
    let target = rng() * total;
    for (let i = 0; i < pool.length; i++) {
        target -= weights[i];
        if (target <= 0) return pool[i];
    }
    return pool[pool.length - 1];
}

// -------------------------------------------------------------------- roles

export interface DealOptions {
    playerCount: number;
    impostorCount: number;
    playerNames: readonly string[];
    secretWord: string;
    /** Ids que fueron infiltrados en la partida anterior, para no repetir. */
    recentImpostorIds?: readonly number[];
    rng?: Rng;
}

/**
 * Reparte roles.
 *
 * El sesgo contra los infiltrados recientes es suave a propósito: excluirlos
 * del todo sería información explotable ("a vos ya te tocó, entonces sos
 * civil"). Barajamos dos veces y nos quedamos con el reparto que menos repita.
 */
export function dealRoles({
    playerCount,
    impostorCount,
    playerNames,
    secretWord,
    recentImpostorIds = [],
    rng = defaultRng,
}: DealOptions): Player[] {
    const impostors = clampImpostors(playerCount, impostorCount);

    const rolesFor = (): PlayerRole[] =>
        shuffle(
            Array.from({ length: playerCount }, (_, i): PlayerRole => (i < impostors ? "Impostor" : "Civil")),
            rng
        );

    const repeats = (roles: PlayerRole[]) =>
        roles.reduce((n, role, i) => (role === "Impostor" && recentImpostorIds.includes(i) ? n + 1 : n), 0);

    let roles = rolesFor();
    if (recentImpostorIds.length > 0 && repeats(roles) > 0) {
        const alternative = rolesFor();
        if (repeats(alternative) < repeats(roles)) roles = alternative;
    }

    return roles.map((role, index) => ({
        id: index,
        name: playerNames[index]?.trim() || `Jugador ${index + 1}`,
        role,
        secretWord: role === "Civil" ? secretWord : null,
        eliminated: false,
    }));
}

/**
 * Cuánto menos probable es que abra el debate un infiltrado.
 *
 * Abrir sin conocer la palabra y sin ninguna pista previa es la peor posición
 * del juego: al infiltrado lo agarran en el primer turno y la ronda se muere
 * antes de empezar. Pero tiene que seguir siendo posible.
 */
const IMPOSTOR_START_WEIGHT = 0.35;

/**
 * Elige quién abre el debate, con sesgo en contra de los infiltraos.
 *
 * Es un sesgo y no una exclusión, y la diferencia es todo el juego. Excluirlos
 * hacía que el que abre fuera un inocente **garantizado**, y la app lo anuncia
 * a pantalla completa y lo deja fijo durante toda la ronda: la mesa recibía un
 * sospechoso descartado gratis, cada ronda, sin deducir nada. Con seis
 * jugadores eso le sacaba un sexto al problema antes de empezar.
 *
 * Con el peso actual, en una mesa de seis con un infiltrado abre el infiltrado
 * en torno al 6% de las rondas: suficientemente raro para que no arruine la
 * partida, suficientemente posible para que no se pueda descartar a nadie.
 */
export function pickStartingPlayer(players: readonly Player[], rng: Rng = defaultRng): Player | undefined {
    const inPlay = alive(players);
    if (inPlay.length === 0) return undefined;

    const weights = inPlay.map((p) => (p.role === "Impostor" ? IMPOSTOR_START_WEIGHT : 1));
    const total = weights.reduce((a, b) => a + b, 0);
    let target = rng() * total;
    for (let i = 0; i < inPlay.length; i++) {
        target -= weights[i];
        if (target <= 0) return inPlay[i];
    }
    return inPlay[inPlay.length - 1];
}

// ---------------------------------------------------------------- votación

export function alive(players: readonly Player[]): Player[] {
    return players.filter((p) => !p.eliminated);
}

export function impostorsAlive(players: readonly Player[]): Player[] {
    return alive(players).filter((p) => p.role === "Impostor");
}

export function civiliansAlive(players: readonly Player[]): Player[] {
    return alive(players).filter((p) => p.role === "Civil");
}

/**
 * Condición de victoria, evaluada sobre el estado actual del tablero.
 *
 * El Pueblo gana sólo cuando no queda ningún infiltrado. Los infiltraos ganan
 * cuando igualan en número a los civiles, porque a partir de ahí ya no pueden
 * perder una votación.
 */
export function checkWinner(players: readonly Player[]): Winner | null {
    if (impostorsAlive(players).length === 0) return "Civiles";
    if (impostorsAlive(players).length >= civiliansAlive(players).length) return "Impostor";
    return null;
}

/**
 * Aplica un voto: elimina al jugador y decide cómo sigue la partida.
 *
 * Si el eliminado es infiltrado se le da la última chance de adivinar la
 * palabra antes de resolver, que es la jugada característica del género.
 */
export function applyVote(players: readonly Player[], votedId: number): { players: Player[]; outcome: VoteOutcome } {
    const next = players.map((p) => (p.id === votedId ? { ...p, eliminated: true } : p));
    const eliminated = next.find((p) => p.id === votedId)!;

    if (eliminated.role === "Impostor") {
        return { players: next, outcome: { kind: "guess", eliminated } };
    }

    const winner = checkWinner(next);
    return {
        players: next,
        outcome: winner ? { kind: "win", eliminated, winner } : { kind: "continue", eliminated },
    };
}

/** Resuelve la partida después de que el infiltrado eliminado arriesga. */
export function resolveGuess(
    players: readonly Player[],
    secretWord: string,
    guess: string
): { correct: boolean; winner: Winner | null } {
    const correct = normalizeGuess(guess) === normalizeGuess(secretWord);
    if (correct) return { correct, winner: "Impostor" };
    return { correct, winner: checkWinner(players) };
}

/**
 * Normaliza para comparar la adivinanza del infiltrao.
 *
 * Se escribe con el pulgar y contra reloj, así que somos deliberadamente
 * permisivos: la descomposición NFD saca todos los diacríticos, la ñ incluida,
 * de modo que "nandu" acierta "Ñandú" y "choripan" acierta "Choripán".
 */
export function normalizeGuess(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

// -------------------------------------------------------------------- nombres

/** Nombres repetidos vuelven ambigua la votación: dos tarjetas idénticas. */
export function duplicateNames(names: readonly string[]): string[] {
    const seen = new Map<string, number>();
    for (const raw of names) {
        const name = raw.trim().toLowerCase();
        if (!name) continue;
        seen.set(name, (seen.get(name) ?? 0) + 1);
    }
    return [...seen.entries()].filter(([, n]) => n > 1).map(([name]) => name);
}
