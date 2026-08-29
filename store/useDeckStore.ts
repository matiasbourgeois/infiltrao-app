import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Deck } from "../types/game";
import { INITIAL_DECKS } from "../data/decks";

/**
 * Cuántas palabras recordamos por mazo antes de permitir que se repitan.
 *
 * Sin memoria, jugando cinco rondas del mismo mazo había un 42% de chance de
 * que saliera una palabra repetida, y ocho rondas lo subían al 80%. Repetir no
 * es sólo aburrido: quien fue civil la ronda anterior ya conoce la palabra, así
 * que si le toca infiltrado gana sin hacer nada.
 */
const MEMORY_PER_DECK = 40;

interface DeckStore {
    customDecks: Deck[];
    /** Palabras ya jugadas, por id de mazo. */
    usedWords: Record<string, string[]>;

    allDecks: () => Deck[];
    addDeck: (deck: Deck) => void;
    updateDeck: (deck: Deck) => void;
    deleteDeck: (id: string) => void;

    usedWordsFor: (deckId: string) => string[];
    markWordUsed: (deckId: string, word: string) => void;
    forgetUsedWords: (deckId?: string) => void;
}

export const useDeckStore = create<DeckStore>()(
    persist(
        (set, get) => ({
            customDecks: [],
            usedWords: {},

            allDecks: () => [...INITIAL_DECKS, ...get().customDecks],

            addDeck: (deck) =>
                set((state) => ({
                    customDecks: [...state.customDecks, { ...deck, isCustom: true }],
                })),

            updateDeck: (updated) =>
                set((state) => ({
                    customDecks: state.customDecks.map((d) =>
                        d.id === updated.id ? { ...updated, isCustom: true } : d
                    ),
                })),

            deleteDeck: (id) =>
                set((state) => {
                    const { [id]: _removed, ...rest } = state.usedWords;
                    return {
                        customDecks: state.customDecks.filter((d) => d.id !== id),
                        usedWords: rest,
                    };
                }),

            usedWordsFor: (deckId) => get().usedWords[deckId] ?? [],

            markWordUsed: (deckId, word) =>
                set((state) => {
                    const previous = state.usedWords[deckId] ?? [];
                    const next = [word, ...previous.filter((w) => w !== word)].slice(0, MEMORY_PER_DECK);
                    return { usedWords: { ...state.usedWords, [deckId]: next } };
                }),

            forgetUsedWords: (deckId) =>
                set((state) => {
                    if (!deckId) return { usedWords: {} };
                    const { [deckId]: _removed, ...rest } = state.usedWords;
                    return { usedWords: rest };
                }),
        }),
        {
            // La clave tiene que seguir siendo la de la v0.
            //
            // Renombrarla dejaba la migración de abajo inalcanzable: zustand lee
            // la clave que se le da, así que en una app actualizada no había
            // nada en la clave nueva, el store arrancaba vacío y los mazos del
            // usuario quedaban huérfanos en la vieja para siempre.
            name: "deck-storage",
            storage: createJSONStorage(() => AsyncStorage),
            version: 1,
            /**
             * La v0 guardaba `words` como `string[]` y no tenía `usedWords`,
             * y su tipo `Difficulty` además aceptaba los nombres en inglés.
             */
            migrate: (persisted, version) => {
                type Persisted = { customDecks?: Deck[]; usedWords?: Record<string, string[]> };
                const state = (persisted ?? {}) as Persisted;
                if (version >= 1) return state;

                const DIFFICULTY: Record<string, Deck["difficulty"]> = {
                    Easy: "Fácil",
                    Medium: "Medio",
                    Hard: "Difícil",
                };

                const customDecks = (state.customDecks ?? []).map((deck) => ({
                    ...deck,
                    difficulty: DIFFICULTY[deck.difficulty as string] ?? deck.difficulty ?? "Medio",
                    words: (deck.words as unknown as (string | Deck["words"][number])[]).map((word) =>
                        typeof word === "string" ? { text: word, family: true } : word
                    ),
                }));
                return { customDecks, usedWords: {} } satisfies Persisted;
            },
        }
    )
);
