import {
    applyVote,
    buildWordPool,
    checkWinner,
    civiliansAlive,
    clampImpostors,
    DURATION_OPTIONS,
    dealRoles,
    duplicateNames,
    impostorsAlive,
    MAX_PLAYERS,
    maxImpostorsFor,
    MIN_PLAYERS,
    normalizeGuess,
    pickSecretWord,
    pickStartingPlayer,
    playableWords,
    recommendedDuration,
    resolveGuess,
    shuffle,
    type Rng,
} from "./engine";
import { Deck, Player, Word } from "../types/game";

/** RNG determinista: recorre la secuencia dada y vuelve a empezar. */
const seq = (values: number[]): Rng => {
    let i = 0;
    return () => values[i++ % values.length];
};

const word = (text: string, family = true, cluster?: string): Word => ({ text, family, cluster });

const deck = (id: string, words: Word[]): Deck => ({
    id,
    name: id,
    icon: "x",
    difficulty: "Medio",
    words,
});

const deal = (roles: ("Civil" | "Impostor")[]): Player[] =>
    roles.map((role, id) => ({
        id,
        name: `J${id + 1}`,
        role,
        secretWord: role === "Civil" ? "asado" : null,
        eliminated: false,
    }));

// ============================================================ mesa y límites

describe("límites de la mesa", () => {
    it("nunca deja que los infiltraos lleguen a un tercio", () => {
        expect(maxImpostorsFor(3)).toBe(1);
        expect(maxImpostorsFor(5)).toBe(1);
        expect(maxImpostorsFor(6)).toBe(1);
        expect(maxImpostorsFor(7)).toBe(2);
        expect(maxImpostorsFor(10)).toBe(3);
    });

    it("acota 3 jugadores con 2 infiltraos, que era la combinación rota", () => {
        expect(clampImpostors(3, 2)).toBe(1);
    });

    it("respeta 2 infiltraos cuando la mesa da", () => {
        expect(clampImpostors(8, 2)).toBe(2);
    });

    it("nunca baja de un infiltrado", () => {
        expect(clampImpostors(10, 0)).toBe(1);
        expect(clampImpostors(10, -5)).toBe(1);
    });
});

describe("duración de la ronda", () => {
    it("escala con la cantidad de jugadores", () => {
        expect(recommendedDuration(3)).toBeLessThan(recommendedDuration(10));
    });

    it("siempre cae en una de las opciones que ofrece la pantalla", () => {
        // Con 7, 8 y 10 jugadores la sugerencia no coincidía con ningún chip y
        // la fila entera se veía sin nada seleccionado.
        for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
            expect(DURATION_OPTIONS).toContain(recommendedDuration(n));
        }
    });

    it("le da al menos 15 segundos por jugador a una mesa grande", () => {
        expect(recommendedDuration(10) / 10).toBeGreaterThanOrEqual(15);
    });

});

// ================================================================== barajado

describe("shuffle", () => {
    it("no muta la entrada", () => {
        const input = [1, 2, 3, 4, 5];
        const copy = [...input];
        shuffle(input, seq([0.5]));
        expect(input).toEqual(copy);
    });

    it("conserva todos los elementos", () => {
        const out = shuffle([1, 2, 3, 4, 5], Math.random);
        expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
    });

    it("reparte los roles sin sesgo de asiento", () => {
        const counts = new Array(5).fill(0);
        for (let i = 0; i < 20000; i++) {
            dealRoles({
                playerCount: 5,
                impostorCount: 1,
                playerNames: [],
                secretWord: "asado",
            }).forEach((p) => {
                if (p.role === "Impostor") counts[p.id]++;
            });
        }
        const expected = 20000 / 5;
        counts.forEach((c) => expect(Math.abs(c - expected) / expected).toBeLessThan(0.1));
    });
});

// ================================================================== palabras

describe("pool de palabras", () => {
    const barrio = deck("barrio", [word("Asado"), word("Fernet"), word("Mate")]);
    const cordoba = deck("cordoba", [word("Fernet"), word("Cuarteto"), word("Culiau", false)]);
    const mix = deck("deck_mix", []);

    it("usa sólo el mazo elegido cuando no es el Mix", () => {
        const pool = buildWordPool({ deck: barrio, allDecks: [barrio, cordoba], familyMode: false });
        expect(pool.map((w) => w.text)).toEqual(["Asado", "Fernet", "Mate"]);
    });

    it("el Mix junta todos los mazos", () => {
        const pool = buildWordPool({ deck: mix, allDecks: [mix, barrio, cordoba], familyMode: false });
        expect(pool.map((w) => w.text).sort()).toEqual(["Asado", "Cuarteto", "Culiau", "Fernet", "Mate"]);
    });

    it("el Mix deduplica las palabras compartidas entre mazos", () => {
        const pool = buildWordPool({ deck: mix, allDecks: [mix, barrio, cordoba], familyMode: false });
        expect(pool.filter((w) => w.text === "Fernet")).toHaveLength(1);
    });

    it("el modo familiar filtra las palabras marcadas", () => {
        const pool = buildWordPool({ deck: cordoba, allDecks: [cordoba], familyMode: true });
        expect(pool.map((w) => w.text)).not.toContain("Culiau");
    });

    it("excluye las palabras ya usadas", () => {
        const pool = buildWordPool({
            deck: barrio,
            allDecks: [barrio],
            familyMode: false,
            usedWords: ["Asado", "Mate"],
        });
        expect(pool.map((w) => w.text)).toEqual(["Fernet"]);
    });

    it("reinicia el ciclo en vez de quedarse sin palabras", () => {
        const pool = buildWordPool({
            deck: barrio,
            allDecks: [barrio],
            familyMode: false,
            usedWords: ["Asado", "Fernet", "Mate"],
        });
        expect(pool).toHaveLength(3);
    });

    it("playableWords no muta el mazo", () => {
        const before = barrio.words.length;
        playableWords(barrio, true);
        expect(barrio.words).toHaveLength(before);
    });

    it("el Mix deja afuera los mazos de público acotado", () => {
        // Ahí no hay forma de avisar, y al que no reconoce la palabra lo votan
        // por dar una pista mala.
        const gamer: Deck = {
            ...deck("gamer", [word("Rushear"), word("Nerfeo")]),
            audience: "Para mesas que jueguen videojuegos",
        };
        const pool = buildWordPool({ deck: mix, allDecks: [mix, barrio, gamer], familyMode: false });
        expect(pool.map((w) => w.text)).not.toContain("Rushear");
        expect(pool.map((w) => w.text)).toContain("Asado");
    });

    it("al deduplicar el Mix conserva la versión que tiene grupo", () => {
        // Si no, el balanceo de grupos del Mix dependía de qué mazo viniera
        // primero en la lista.
        const sinGrupo = deck("a", [word("Gravedad")]);
        const conGrupo = deck("b", [word("Gravedad", true, "fisica")]);
        const pool = buildWordPool({ deck: mix, allDecks: [mix, sinGrupo, conGrupo], familyMode: false });
        expect(pool).toHaveLength(1);
        expect(pool[0].cluster).toBe("fisica");
    });
});

describe("elección de la palabra secreta", () => {
    it("devuelve undefined con un pool vacío", () => {
        expect(pickSecretWord([])).toBeUndefined();
    });

    it("siempre devuelve una palabra del pool", () => {
        const pool = [word("a"), word("b"), word("c")];
        for (let i = 0; i < 200; i++) {
            expect(pool).toContain(pickSecretWord(pool));
        }
    });

    it("favorece a las palabras fuera del grupo saturado", () => {
        // Seis partes del cuerpo contra una sola palabra suelta: sin pesos,
        // "Imán" saldría 1 de 7 veces.
        const pool = [
            word("Corazón", true, "cuerpo"),
            word("Pulmón", true, "cuerpo"),
            word("Hígado", true, "cuerpo"),
            word("Cerebro", true, "cuerpo"),
            word("Músculo", true, "cuerpo"),
            word("Sangre", true, "cuerpo"),
            word("Imán"),
        ];
        let iman = 0;
        for (let i = 0; i < 20000; i++) {
            if (pickSecretWord(pool)?.text === "Imán") iman++;
        }
        const share = iman / 20000;
        expect(share).toBeGreaterThan(1 / 7);
        expect(share).toBeCloseTo(0.5, 1);
    });
});

// ===================================================================== roles

describe("reparto de roles", () => {
    it("reparte exactamente la cantidad pedida de infiltraos", () => {
        const players = dealRoles({
            playerCount: 8,
            impostorCount: 2,
            playerNames: [],
            secretWord: "asado",
        });
        expect(players).toHaveLength(8);
        expect(players.filter((p) => p.role === "Impostor")).toHaveLength(2);
    });

    it("acota los infiltraos a lo que la mesa tolera", () => {
        const players = dealRoles({
            playerCount: 3,
            impostorCount: 2,
            playerNames: [],
            secretWord: "asado",
        });
        expect(players.filter((p) => p.role === "Impostor")).toHaveLength(1);
    });

    it("le da la palabra a los civiles y se la niega a los infiltraos", () => {
        const players = dealRoles({
            playerCount: 6,
            impostorCount: 1,
            playerNames: [],
            secretWord: "choripán",
        });
        players.forEach((p) => {
            expect(p.secretWord).toBe(p.role === "Civil" ? "choripán" : null);
        });
    });

    it("usa el nombre por defecto cuando está vacío", () => {
        const players = dealRoles({
            playerCount: 3,
            impostorCount: 1,
            playerNames: ["Nico", "  ", ""],
            secretWord: "asado",
        });
        expect(players.map((p) => p.name)).toEqual(["Nico", "Jugador 2", "Jugador 3"]);
    });

    it("arranca con todos en juego", () => {
        const players = dealRoles({
            playerCount: 5,
            impostorCount: 1,
            playerNames: [],
            secretWord: "asado",
        });
        expect(players.every((p) => !p.eliminated)).toBe(true);
    });

    it("reduce la chance de que repita el mismo infiltrado", () => {
        let repeats = 0;
        const runs = 5000;
        for (let i = 0; i < runs; i++) {
            const players = dealRoles({
                playerCount: 4,
                impostorCount: 1,
                playerNames: [],
                secretWord: "asado",
                recentImpostorIds: [0],
            });
            if (players[0].role === "Impostor") repeats++;
        }
        // Sin sesgo sería 25%. Con el desempate a dos barajadas, ~6%.
        expect(repeats / runs).toBeLessThan(0.15);
        // Pero nunca cero: excluirlo del todo sería información explotable.
        expect(repeats).toBeGreaterThan(0);
    });
});

describe("quién abre el debate", () => {
    it("le toca al infiltrado mucho menos, pero le toca", () => {
        // Excluirlo del todo hacía que el que abre fuera un inocente
        // garantizado, y la app lo anuncia a pantalla completa: la mesa se
        // llevaba un sospechoso descartado gratis en cada ronda.
        let impostorOpens = 0;
        const runs = 20000;
        for (let i = 0; i < runs; i++) {
            const players = dealRoles({
                playerCount: 6,
                impostorCount: 1,
                playerNames: [],
                secretWord: "asado",
            });
            if (pickStartingPlayer(players)!.role === "Impostor") impostorOpens++;
        }
        const share = impostorOpens / runs;
        // Sin sesgo sería 1/6 = 16,7%.
        expect(share).toBeLessThan(0.11);
        // Pero nunca cero: si no, es información y no azar.
        expect(share).toBeGreaterThan(0.02);
    });

    it("ignora a los eliminados", () => {
        const players = deal(["Civil", "Civil", "Impostor"]);
        players[0].eliminated = true;
        for (let i = 0; i < 500; i++) {
            expect(pickStartingPlayer(players)!.id).not.toBe(0);
        }
    });

    it("cae en cualquiera si no quedan civiles", () => {
        const players = deal(["Impostor", "Impostor"]);
        expect(pickStartingPlayer(players)).toBeDefined();
    });
});

// ================================================================== victoria

describe("condición de victoria", () => {
    it("el Pueblo gana sólo cuando no queda ningún infiltrado", () => {
        const players = deal(["Civil", "Civil", "Impostor"]);
        expect(checkWinner(players)).toBeNull();
        players[2].eliminated = true;
        expect(checkWinner(players)).toBe("Civiles");
    });

    it("los infiltraos ganan al igualar en número a los civiles", () => {
        const players = deal(["Civil", "Civil", "Impostor"]);
        players[0].eliminated = true;
        expect(checkWinner(players)).toBe("Impostor");
    });

    it("con 2 infiltraos, eliminar a uno NO le da la victoria al Pueblo", () => {
        // Éste es exactamente el bug que tenía la app.
        const players = deal(["Civil", "Civil", "Civil", "Civil", "Civil", "Civil", "Impostor", "Impostor"]);
        players[6].eliminated = true;
        expect(checkWinner(players)).toBeNull();
        players[7].eliminated = true;
        expect(checkWinner(players)).toBe("Civiles");
    });

    it("cuenta bien a los vivos", () => {
        const players = deal(["Civil", "Civil", "Impostor", "Impostor"]);
        players[0].eliminated = true;
        players[2].eliminated = true;
        expect(civiliansAlive(players)).toHaveLength(1);
        expect(impostorsAlive(players)).toHaveLength(1);
    });
});

describe("aplicar un voto", () => {
    it("no muta el array original", () => {
        const players = deal(["Civil", "Civil", "Impostor"]);
        applyVote(players, 2);
        expect(players.every((p) => !p.eliminated)).toBe(true);
    });

    it("votar a un civil puede darle la partida a los infiltraos", () => {
        const players = deal(["Civil", "Civil", "Impostor"]);
        const { outcome } = applyVote(players, 0);
        expect(outcome).toEqual({
            kind: "win",
            eliminated: expect.objectContaining({ id: 0 }),
            winner: "Impostor",
        });
    });

    it("votar a un civil sin cerrar la partida la continúa", () => {
        const players = deal(["Civil", "Civil", "Civil", "Civil", "Impostor"]);
        const { outcome } = applyVote(players, 0);
        expect(outcome.kind).toBe("continue");
    });

    it("eliminar a un infiltrado le da su chance de adivinar", () => {
        const players = deal(["Civil", "Civil", "Impostor"]);
        const { outcome } = applyVote(players, 2);
        expect(outcome.kind).toBe("guess");
    });

    it("una partida de 8 con 2 infiltraos necesita dos rondas", () => {
        let players = deal(["Civil", "Civil", "Civil", "Civil", "Civil", "Civil", "Impostor", "Impostor"]);

        const first = applyVote(players, 6);
        expect(first.outcome.kind).toBe("guess");
        players = first.players;
        // Falla la adivinanza: la partida sigue, no la gana nadie todavía.
        expect(resolveGuess(players, "asado", "mate").winner).toBeNull();

        const second = applyVote(players, 7);
        expect(second.outcome.kind).toBe("guess");
        players = second.players;
        expect(resolveGuess(players, "asado", "mate").winner).toBe("Civiles");
    });
});

describe("la última chance del infiltrao", () => {
    const players = deal(["Civil", "Civil", "Impostor"]);
    const eliminated = applyVote(players, 2).players;

    it("acertar le roba la victoria al Pueblo", () => {
        expect(resolveGuess(eliminated, "asado", "asado")).toEqual({ correct: true, winner: "Impostor" });
    });

    it("errar deja que gane el Pueblo", () => {
        expect(resolveGuess(eliminated, "asado", "mate")).toEqual({ correct: false, winner: "Civiles" });
    });

    it("tolera acentos, mayúsculas y espacios de más", () => {
        expect(resolveGuess(eliminated, "Choripán", "  CHORIPAN ").correct).toBe(true);
        expect(resolveGuess(eliminated, "Mar del Plata", "mar  del   plata").correct).toBe(true);
    });

    it("normaliza igual que el comparador", () => {
        expect(normalizeGuess("  Agujero   Negro ")).toBe("agujero negro");
        // La ñ también se descompone: es a propósito, para que quien escriba
        // rápido con el teclado en inglés igual acierte.
        expect(normalizeGuess("Ñandú")).toBe("nandu");
        expect(resolveGuess(eliminated, "Ñandú", "nandu").correct).toBe(true);
    });
});

// =================================================================== nombres

describe("nombres repetidos", () => {
    it("detecta duplicados sin importar mayúsculas ni espacios", () => {
        expect(duplicateNames(["Nico", "nico ", "Ana"])).toEqual(["nico"]);
    });

    it("ignora los vacíos", () => {
        expect(duplicateNames(["", "  ", "Ana"])).toEqual([]);
    });

    it("no reporta nada cuando son todos distintos", () => {
        expect(duplicateNames(["Ana", "Beto", "Cami"])).toEqual([]);
    });
});
