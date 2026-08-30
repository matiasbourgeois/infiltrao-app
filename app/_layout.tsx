import { useCallback, useEffect } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
    useFonts,
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_900Black,
} from "@expo-google-fonts/archivo";
import { DialogProvider } from "../ui/Dialog";
import { colors } from "../theme/tokens";

/**
 * Ancla los deep links a la home.
 *
 * Sin esto, abrir cualquier ruta directa arma un stack de una sola pantalla, y
 * entonces el `router.back()` de todas las flechas de encabezado es un no-op
 * silencioso: los botones parecen rotos.
 */
export const unstable_settings = { anchor: "index" };

// El splash se mantiene hasta que las fuentes estén listas. Si no, la app
// aparece un instante con la tipografía del sistema y después salta a Archivo.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
    const [fontsLoaded, fontError] = useFonts({
        Archivo_400Regular,
        Archivo_500Medium,
        Archivo_600SemiBold,
        Archivo_700Bold,
        Archivo_900Black,
    });

    // Si las fuentes fallan seguimos igual con las del sistema: quedarse en el
    // splash para siempre es peor que verse distinto.
    const ready = fontsLoaded || !!fontError;

    const onReady = useCallback(() => {
        if (ready) SplashScreen.hideAsync().catch(() => {});
    }, [ready]);

    useEffect(() => {
        onReady();
    }, [onReady]);

    if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

    return (
        <SafeAreaProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <DialogProvider>
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            contentStyle: { backgroundColor: colors.bg },
                            animation: "fade",
                            animationDuration: 220,
                        }}
                    >
                        <Stack.Screen name="index" />
                        {/*
                         * Las pantallas de partida no se pueden abandonar con el
                         * gesto de deslizar: volver atrás a mitad de juego
                         * permitía repartir los roles de nuevo y arruinar la
                         * partida en curso.
                         */}
                        <Stack.Screen name="game/role-reveal" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="game/starting" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="game/round" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="game/vote" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="game/elimination" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="game/guess" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="game/result" options={{ gestureEnabled: false }} />
                    </Stack>
                    {/* Fondo oscuro en toda la app: los íconos del sistema van claros. */}
                    <StatusBar style="light" />
                </DialogProvider>
            </GestureHandlerRootView>
        </SafeAreaProvider>
    );
}
