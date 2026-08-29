import { useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Eye from "lucide-react-native/icons/eye";
import MessageCircle from "lucide-react-native/icons/message-circle";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import Trophy from "lucide-react-native/icons/trophy";
import Users from "lucide-react-native/icons/users";
import { COLORS } from "../constants/theme";
import { Button } from "../components/Button";
import { useSettingsStore } from "../store/useSettingsStore";
import { useHaptics } from "../hooks/useHaptics";

/**
 * Cómo se juega.
 *
 * Antes la única explicación del juego aparecía en la pantalla de ronda,
 * después de repartir los roles y de que el celular ya hubiera dado la vuelta
 * entera a la mesa. La condición de victoria aparecía recién en la votación.
 */
export default function RulesScreen() {
    const markIntroSeen = useSettingsStore((s) => s.markIntroSeen);
    const haptics = useHaptics();

    // Se marca al abrir, no al cerrar con el botón: saliendo con el gesto o con
    // atrás, el cartel de "¿primera vez?" quedaba para siempre en la home.
    useEffect(() => {
        markIntroSeen();
    }, [markIntroSeen]);

    const close = () => {
        haptics.light();
        if (router.canGoBack()) router.back();
        else router.replace("/");
    };

    return (
        <View className="flex-1 bg-white">
            <LinearGradient colors={["#F5F3FF", "#FFFFFF"]} style={{ position: "absolute", inset: 0 }} />

            <SafeAreaView className="flex-1">
                <View className="flex-1 px-8 pt-6">
                    <View className="flex-row items-center mb-8">
                        <TouchableOpacity
                            onPress={close}
                            accessibilityRole="button"
                            accessibilityLabel="Volver"
                            hitSlop={10}
                            style={{ width: 48, height: 48 }}
                            className="bg-white rounded-2xl items-center justify-center border border-gray-100"
                        >
                            <ChevronLeft size={24} color={COLORS.gray[900]} />
                        </TouchableOpacity>
                        <View className="ml-5 flex-1">
                            <Text className="text-4xl font-black text-gray-900 tracking-tighter">Cómo se juega</Text>
                            <Text className="text-primary font-bold text-[11px] uppercase tracking-[4px]">
                                Se aprende en un minuto
                            </Text>
                        </View>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                        <View className="bg-white border border-gray-100 rounded-[32px] p-7 mb-6">
                            <Text className="text-gray-600 font-medium leading-7 text-base">
                                Todos comparten una <Text className="font-black text-primary">palabra secreta</Text>{" "}
                                — todos menos uno. Ese es el{" "}
                                <Text className="font-black text-secondary-dark">Infiltrao</Text>, y no tiene ni idea de
                                cuál es. El resto tiene que descubrirlo y votarlo antes de quedarse sin mayoría.
                            </Text>
                        </View>

                        <Step
                            n={1}
                            icon={<Eye size={20} color={COLORS.primary.DEFAULT} />}
                            title="Cada uno mira su carta"
                            body="El celular va pasando de mano en mano. Antes de cada carta hay una pantalla que dice a quién le toca: no la destapes si no sos vos. Los del Pueblo ven la palabra; el Infiltrao ve que le tocó ser Infiltrao."
                        />
                        <Step
                            n={2}
                            icon={<MessageCircle size={20} color={COLORS.primary.DEFAULT} />}
                            title="Ronda de pistas"
                            body="Empieza el jugador que marca la app, y después sigue el de su izquierda. Cada uno dice UNA sola palabra relacionada con la clave, sin repetir las que ya dijeron."
                        />
                        <Step
                            n={3}
                            icon={<ShieldAlert size={20} color={COLORS.secondary.DEFAULT} />}
                            title="El truco está en la medida"
                            body="Si tu pista es demasiado obvia, le regalás la palabra al Infiltrao. Si es demasiado rara, te van a votar a vos. Y si sos el Infiltrao: escuchá, inventá algo que suene razonable y tratá de deducirla."
                        />
                        <Step
                            n={4}
                            icon={<Users size={20} color={COLORS.primary.DEFAULT} />}
                            title="Debate y votación"
                            body="Cuando termina la vuelta, discuten y votan a un sospechoso. El votado queda afuera y se revela si era del Pueblo o Infiltrao. Si la partida sigue, arranca otra ronda con los que quedan."
                        />
                        <Step
                            n={5}
                            icon={<Trophy size={20} color={COLORS.primary.DEFAULT} />}
                            title="Cómo se gana"
                            body="El Pueblo gana cuando no queda ningún Infiltrao en la mesa. Los Infiltraos ganan cuando quedan tantos como jugadores del Pueblo. Ojo: al Infiltrao que cae le queda una última chance de arriesgar la palabra, y si acierta, gana igual."
                        />

                        <View className="bg-gray-50 border border-gray-100 rounded-[28px] p-6 mt-2">
                            <Text className="text-gray-500 font-black text-[10px] uppercase tracking-[3px] mb-2">
                                Consejo
                            </Text>
                            <Text className="text-gray-500 font-medium leading-6 text-sm">
                                El primero en hablar la tiene más difícil que el último: cuantas más pistas
                                escuchaste, más fácil es esconderte. Si te toca abrir, no te la juegues con
                                una pista rebuscada.
                            </Text>
                        </View>
                    </ScrollView>

                    <View className="pb-10 pt-4">
                        <Button label="ENTENDIDO" size="xl" onPress={close} className="h-20" />
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}

function Step({
    n,
    icon,
    title,
    body,
}: {
    n: number;
    icon: React.ReactNode;
    title: string;
    body: string;
}) {
    return (
        <View className="flex-row mb-6">
            <View className="items-center mr-4">
                <View className="w-11 h-11 rounded-2xl bg-white border border-gray-100 items-center justify-center">
                    {icon}
                </View>
                <Text className="text-gray-300 font-black text-xs mt-2">{n}</Text>
            </View>
            <View className="flex-1 pt-1">
                <Text className="text-gray-900 font-black text-lg tracking-tight mb-1">{title}</Text>
                <Text className="text-gray-500 font-medium leading-6 text-sm">{body}</Text>
            </View>
        </View>
    );
}
