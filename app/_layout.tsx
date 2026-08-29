import { Stack } from "expo-router";
import "../global.css";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { cssInterop } from "nativewind";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../constants/theme";

/**
 * NativeWind sólo traduce `className` en los componentes que registra.
 *
 * `LinearGradient` no estaba en esa lista. En Android funcionaba igual de
 * casualidad, porque ahí el componente nativo se envuelve en un `View` —que sí
 * está registrado— y termina consumiendo la clase. En iOS el mismo componente
 * es la vista nativa directa: `className` no figura entre sus atributos válidos
 * y React Native lo descartaba en silencio.
 *
 * El resultado en iOS era que todos los botones perdían su padding, las
 * tarjetas de mazo colapsaban y el gradiente de la carta de rol se renderizaba
 * de 0×0, dejando texto blanco sobre fondo blanco.
 */
cssInterop(LinearGradient, { className: "style" });

/**
 * Ancla los deep links a la home.
 *
 * Sin esto, abrir cualquier ruta directa arma un stack de una sola pantalla, y
 * entonces el `router.back()` de todas las flechitas de encabezado es un no-op
 * silencioso: los botones parecen rotos.
 */
export const unstable_settings = { anchor: "index" };

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <Stack
                    screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: COLORS.background.base },
                    }}
                >
                    <Stack.Screen name="index" />
                    {/*
                     * Las pantallas de partida no se pueden abandonar con el gesto
                     * de deslizar: volver atrás a mitad de juego permitía repartir
                     * los roles de nuevo y arruinar la partida en curso.
                     */}
                    <Stack.Screen name="game/role-reveal" options={{ gestureEnabled: false }} />
                    <Stack.Screen name="game/starting" options={{ gestureEnabled: false }} />
                    <Stack.Screen name="game/round" options={{ gestureEnabled: false }} />
                    <Stack.Screen name="game/vote" options={{ gestureEnabled: false }} />
                    <Stack.Screen name="game/elimination" options={{ gestureEnabled: false }} />
                    <Stack.Screen name="game/guess" options={{ gestureEnabled: false }} />
                    <Stack.Screen name="game/result" options={{ gestureEnabled: false }} />
                </Stack>
                <StatusBar style="dark" />
            </GestureHandlerRootView>
        </SafeAreaProvider>
    );
}
