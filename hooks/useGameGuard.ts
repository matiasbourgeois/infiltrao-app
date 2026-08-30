import { useCallback, useEffect, useRef } from "react";
import { BackHandler } from "react-native";
import { router } from "expo-router";
import { useGameStore } from "../store/useGameStore";
import { useDialog } from "../ui/Dialog";
import { GamePhase } from "../types/game";

/**
 * Devuelve `true` si la pantalla se puede mostrar, y si no, saca de ahí.
 *
 * Sirve para dos cosas a la vez. Una: abrir una ruta de partida con un deep
 * link en frío dejaba una pantalla en blanco sin salida, porque no había
 * jugadores y el componente devolvía `null`. La otra: el store ya mantenía
 * `gamePhase` y no lo leía nadie, así que la fase no garantizaba nada.
 */
export function useGameGuard(allowed: GamePhase | GamePhase[]): boolean {
    const gamePhase = useGameStore.getState().gamePhase;
    const hasPlayers = useGameStore.getState().players.length > 0;

    const phases = Array.isArray(allowed) ? allowed : [allowed];

    // La validación es sólo al montar, a propósito.
    //
    // Lo que hay que atajar es *entrar* a una pantalla en un estado imposible:
    // un deep link en frío, o volver a una ruta vieja. Una vez adentro, cada
    // pantalla maneja su propia navegación, y redirigir ante cualquier cambio
    // de fase pelearía con esas transiciones — al terminar la partida, por
    // ejemplo, limpiar el estado dispararía un redirect a la home al mismo
    // tiempo que la pantalla está desarmando el stack por su cuenta.
    const validOnMount = useRef(hasPlayers && phases.includes(gamePhase));

    useEffect(() => {
        if (validOnMount.current) return;
        // `replace` desde una ruta de juego reemplaza sólo la de arriba, así que
        // dejaría dos veces la home y el botón de atrás llevaría de la home a la
        // home. `dismissAll` desarma el stack; si ya estamos en la raíz, no hay
        // nada que desarmar y `replace` alcanza.
        if (router.canGoBack()) router.dismissAll();
        else router.replace("/");
    }, []);

    return validOnMount.current;
}

/**
 * Intercepta el botón físico de atrás durante la partida.
 *
 * Las pantallas de juego ya tienen `gestureEnabled: false`, pero eso sólo
 * desactiva el gesto de iOS: en Android el botón de atrás seguía sacándote de
 * la partida en curso. Y como el flujo usa `replace` para no acumular
 * pantallas, atrás te dejaba en la home con una partida a medias corriendo.
 *
 * En vez de bloquearlo en seco, ofrece abandonar: el que se equivocó de botón
 * cancela, y el que quiere salir tiene por dónde.
 */
export function useAbandonGame() {
    const resetGame = useGameStore((s) => s.resetGame);
    const dialog = useDialog();

    const abandon = useCallback(() => {
        dialog.confirm({
            title: "¿Abandonar la partida?",
            message: "Se pierde la ronda en curso y vuelven al inicio.",
            confirmLabel: "Abandonar",
            cancelLabel: "Seguir jugando",
            onConfirm: () => {
                router.dismissAll();
                resetGame();
            },
        });
    }, [dialog, resetGame]);

    useEffect(() => {
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            abandon();
            return true; // Nos hacemos cargo del evento: no navega solo.
        });
        return () => subscription.remove();
    }, [abandon]);

    return abandon;
}
