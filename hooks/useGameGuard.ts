import { useEffect } from "react";
import { router } from "expo-router";
import { useGameStore } from "../store/useGameStore";
import { GamePhase } from "../types/game";

/**
 * Devuelve `true` si la pantalla se puede mostrar, y si no, manda a la home.
 *
 * Sirve para dos cosas a la vez. Una: abrir una ruta de partida con un deep
 * link en frío dejaba una pantalla en blanco sin salida, porque no había
 * jugadores y el componente devolvía `null`. La otra: el store ya mantenía
 * `gamePhase` y no lo leía nadie, así que la fase no garantizaba nada.
 */
export function useGameGuard(allowed: GamePhase | GamePhase[]): boolean {
    const gamePhase = useGameStore((s) => s.gamePhase);
    const hasPlayers = useGameStore((s) => s.players.length > 0);

    const phases = Array.isArray(allowed) ? allowed : [allowed];
    const ok = hasPlayers && phases.includes(gamePhase);

    useEffect(() => {
        if (!ok) router.replace("/");
    }, [ok]);

    return ok;
}
