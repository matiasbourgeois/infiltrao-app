import { INITIAL_DECKS, MIX_DECK_ID, deckWordCount } from "./decks";
import { buildWordPool, playableWords } from "../game/engine";

const playable = INITIAL_DECKS.filter((d) => d.id !== MIX_DECK_ID);

/**
 * Invariantes del contenido.
 *
 * Los mazos son el activo del proyecto y se editan a mano, así que conviene
 * que las reglas que los hacen jugables estén escritas y no en la cabeza de
 * quien los escribió.
 */

describe("estructura de los mazos", () => {
    it("todos los ids son únicos", () => {
        const ids = INITIAL_DECKS.map((d) => d.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("el Mix está primero y no trae palabras propias", () => {
        expect(INITIAL_DECKS[0].id).toBe(MIX_DECK_ID);
        expect(INITIAL_DECKS[0].words).toHaveLength(0);
    });

    it("el Mix reporta el tamaño real de su pool, no cero", () => {
        expect(deckWordCount(INITIAL_DECKS[0])).toBeGreaterThan(400);
    });

    it("cada mazo jugable tiene al menos 35 palabras", () => {
        // Con menos, la memoria anti-repetición se agota en una sola noche.
        for (const deck of playable) {
            expect({ deck: deck.id, words: deck.words.length }).toEqual({
                deck: deck.id,
                words: expect.any(Number),
            });
            expect(deck.words.length).toBeGreaterThanOrEqual(35);
        }
    });

    it("ningún mazo repite palabras internamente", () => {
        for (const deck of playable) {
            const texts = deck.words.map((w) => w.text.toLowerCase());
            const dupes = texts.filter((t, i) => texts.indexOf(t) !== i);
            expect({ deck: deck.id, dupes }).toEqual({ deck: deck.id, dupes: [] });
        }
    });

    it("ninguna palabra queda vacía ni con espacios de sobra", () => {
        for (const deck of playable) {
            for (const word of deck.words) {
                expect(word.text).toBe(word.text.trim());
                expect(word.text.length).toBeGreaterThan(0);
            }
        }
    });
});

describe("legibilidad en pantalla", () => {
    it("ninguna palabra pasa de 18 caracteres", () => {
        // La carta de rol ajusta el tamaño de fuente, pero más allá de esto
        // queda ilegible en un teléfono chico.
        const tooLong = playable.flatMap((d) =>
            d.words.filter((w) => w.text.length > 18).map((w) => `${d.id}: ${w.text}`)
        );
        expect(tooLong).toEqual([]);
    });

    it("ninguna palabra pasa de tres tokens", () => {
        const tooMany = playable.flatMap((d) =>
            d.words.filter((w) => w.text.split(/\s+/).length > 3).map((w) => `${d.id}: ${w.text}`)
        );
        expect(tooMany).toEqual([]);
    });
});

describe("modo familiar", () => {
    it("cada mazo queda jugable con el filtro activo", () => {
        // Ésta era la trampa: con el filtro aplicado de verdad sobre los mazos
        // viejos, Lunfardo se quedaba con 10 palabras de 20.
        for (const deck of playable) {
            const family = playableWords(deck, true);
            expect({ deck: deck.id, words: family.length }).toEqual({
                deck: deck.id,
                words: expect.any(Number),
            });
            expect(family.length).toBeGreaterThanOrEqual(30);
        }
    });

    it("el pool del Mix sigue siendo grande con el filtro activo", () => {
        const pool = buildWordPool({
            deck: INITIAL_DECKS[0],
            allDecks: INITIAL_DECKS,
            familyMode: true,
        });
        expect(pool.length).toBeGreaterThan(400);
    });

    it("el filtro saca efectivamente algo", () => {
        // Si no sacara nada, el switch sería decorativo otra vez.
        const all = playable.flatMap((d) => d.words);
        expect(all.filter((w) => !w.family).length).toBeGreaterThan(10);
    });
});

describe("grupos semánticos", () => {
    it("ningún grupo se come más de la mitad de su mazo", () => {
        // Un grupo dominante hace que una sola pista sirva para media baraja y
        // el infiltrado zafa sin saber nada.
        for (const deck of playable) {
            const sizes = new Map<string, number>();
            for (const word of deck.words) {
                if (!word.cluster) continue;
                sizes.set(word.cluster, (sizes.get(word.cluster) ?? 0) + 1);
            }
            for (const [cluster, size] of sizes) {
                expect({ deck: deck.id, cluster, share: size / deck.words.length }).toEqual({
                    deck: deck.id,
                    cluster,
                    share: expect.any(Number),
                });
                expect(size / deck.words.length).toBeLessThan(0.5);
            }
        }
    });

    it("un grupo con una sola palabra es un grupo mal puesto", () => {
        for (const deck of playable) {
            const sizes = new Map<string, number>();
            for (const word of deck.words) {
                if (!word.cluster) continue;
                sizes.set(word.cluster, (sizes.get(word.cluster) ?? 0) + 1);
            }
            const singletons = [...sizes.entries()].filter(([, n]) => n < 2).map(([c]) => `${deck.id}: ${c}`);
            expect(singletons).toEqual([]);
        }
    });
});

describe("el pool del sorteo", () => {
    it("el Mix deduplica las palabras que comparten dos mazos", () => {
        const pool = buildWordPool({
            deck: INITIAL_DECKS[0],
            allDecks: INITIAL_DECKS,
            familyMode: false,
        });
        const texts = pool.map((w) => w.text.toLowerCase());
        expect(new Set(texts).size).toBe(texts.length);
    });

    it("cada mazo por separado alcanza para una noche larga", () => {
        for (const deck of playable) {
            const pool = buildWordPool({ deck, allDecks: INITIAL_DECKS, familyMode: false });
            expect(pool.length).toBeGreaterThanOrEqual(35);
        }
    });
});

describe("la cuenta de palabras que ve el usuario", () => {
    it("el Mix no cuenta los mazos de público acotado", () => {
        // Si los contara mentiría: el sorteo del Mix los deja afuera.
        const gated = INITIAL_DECKS.filter((d) => d.audience);
        expect(gated.length).toBeGreaterThan(0);

        const gatedWords = gated.reduce((n, d) => n + d.words.length, 0);
        const total = playable.reduce((n, d) => n + d.words.length, 0);
        expect(deckWordCount(INITIAL_DECKS[0])).toBeLessThanOrEqual(total - gatedWords);
    });

    it("baja con el Modo Familiar activo", () => {
        const lunfardo = INITIAL_DECKS.find((d) => d.id === "lunfardo")!;
        expect(deckWordCount(lunfardo, [], true)).toBeLessThan(deckWordCount(lunfardo));
    });

    it("suma los mazos propios al Mix", () => {
        const mine = {
            ...playable[0],
            id: "mio",
            words: [{ text: "palabradelgrupo", family: true }],
        };
        expect(deckWordCount(INITIAL_DECKS[0], [mine])).toBe(deckWordCount(INITIAL_DECKS[0]) + 1);
    });
});
