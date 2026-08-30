import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import Eye from "lucide-react-native/icons/eye";
import MessageCircle from "lucide-react-native/icons/message-circle";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import Trophy from "lucide-react-native/icons/trophy";
import Users from "lucide-react-native/icons/users";
import { useSettingsStore } from "../store/useSettingsStore";
import { Screen, Header } from "../ui/Screen";
import { Text } from "../ui/Text";
import { Button } from "../ui/Button";
import { Surface } from "../ui/Surface";
import { colors, motion, radius, space } from "../theme/tokens";

/**
 * Cómo se juega.
 *
 * Antes la única explicación del juego aparecía en la pantalla de ronda,
 * después de repartir los roles y de que el celular ya hubiera dado la vuelta
 * entera a la mesa. La condición de victoria aparecía recién en la votación.
 */
export default function RulesScreen() {
    const markIntroSeen = useSettingsStore((s) => s.markIntroSeen);

    // Se marca al abrir, no al cerrar con el botón: saliendo con el gesto o con
    // atrás, el cartel de "¿primera vez?" quedaba para siempre en la home.
    useEffect(() => {
        markIntroSeen();
    }, [markIntroSeen]);

    const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

    return (
        <Screen>
            <Header title="Cómo se juega" eyebrow="Se aprende en un minuto" onBack={close} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <Animated.View entering={FadeInDown.duration(motion.base)}>
                    <Surface>
                        <Text variant="body" tone="muted">
                            Todos comparten una <Text variant="bodyStrong" tone="accent">palabra secreta</Text> — todos
                            menos uno. Ese es el <Text variant="bodyStrong" tone="warn">Infiltrao</Text>, y no tiene ni
                            idea de cuál es. El resto tiene que descubrirlo y votarlo antes de quedarse sin mayoría.
                        </Text>
                    </Surface>
                </Animated.View>

                <Step
                    n={1}
                    delay={80}
                    icon={<Eye size={19} color={colors.accentBright} />}
                    title="Cada uno mira su carta"
                    body="El celular va pasando de mano en mano. Antes de cada carta hay una pantalla que dice a quién le toca: no la destapes si no sos vos."
                />
                <Step
                    n={2}
                    delay={140}
                    icon={<MessageCircle size={19} color={colors.accentBright} />}
                    title="Ronda de pistas"
                    body="Empieza el jugador que marca la app, y después sigue el de su izquierda. Cada uno dice UNA sola palabra relacionada con la clave, sin repetir las que ya dijeron."
                />
                <Step
                    n={3}
                    delay={200}
                    icon={<ShieldAlert size={19} color={colors.warn} />}
                    title="El truco está en la medida"
                    body="Si tu pista es demasiado obvia, le regalás la palabra al Infiltrao. Si es demasiado rara, te van a votar a vos. Y si sos el Infiltrao: escuchá, inventá algo que suene razonable y tratá de deducirla."
                />
                <Step
                    n={4}
                    delay={260}
                    icon={<Users size={19} color={colors.accentBright} />}
                    title="Debate y votación"
                    body="Cuando termina la vuelta, discuten y votan a un sospechoso. El votado queda afuera y se revela si era del Pueblo o Infiltrao. Si la partida sigue, arranca otra ronda con los que quedan."
                />
                <Step
                    n={5}
                    delay={320}
                    icon={<Trophy size={19} color={colors.accentBright} />}
                    title="Cómo se gana"
                    body="El Pueblo gana cuando no queda ningún Infiltrao en la mesa. Los Infiltraos ganan cuando quedan tantos como jugadores del Pueblo. Ojo: al Infiltrao que cae le queda una última chance de arriesgar la palabra, y si acierta, gana igual."
                />

                <Animated.View entering={FadeInDown.delay(380).duration(motion.base)} style={styles.tip}>
                    <Surface level="outlined">
                        <Text variant="label" tone="faint">
                            Consejo
                        </Text>
                        <Text variant="small" tone="muted" style={styles.tipText}>
                            El primero en hablar la tiene más difícil que el último: cuantas más pistas escuchaste, más
                            fácil es esconderte. Si te toca abrir, no te la juegues con una pista rebuscada.
                        </Text>
                    </Surface>
                </Animated.View>
            </ScrollView>

            <View style={styles.footer}>
                <Button label="Entendido" onPress={close} />
            </View>
        </Screen>
    );
}

function Step({
    n,
    delay,
    icon,
    title,
    body,
}: {
    n: number;
    delay: number;
    icon: React.ReactNode;
    title: string;
    body: string;
}) {
    return (
        <Animated.View entering={FadeInDown.delay(delay).duration(motion.base)} style={styles.step}>
            <View style={styles.stepRail}>
                <View style={styles.stepIcon}>{icon}</View>
                <Text variant="label" tone="faint" style={styles.stepNumber}>
                    {n}
                </Text>
            </View>
            <View style={styles.stepBody}>
                <Text variant="heading">{title}</Text>
                <Text variant="small" tone="muted" style={styles.stepText}>
                    {body}
                </Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingBottom: space.lg },
    step: { flexDirection: "row", gap: space.lg, marginTop: space.xl },
    stepRail: { alignItems: "center", width: 44 },
    stepIcon: {
        width: 44,
        height: 44,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceStrong,
        alignItems: "center",
        justifyContent: "center",
    },
    stepNumber: { marginTop: space.sm },
    stepBody: { flex: 1, paddingTop: space.xs },
    stepText: { marginTop: space.xs },
    tip: { marginTop: space.xxl },
    tipText: { marginTop: space.sm },
    footer: { paddingTop: space.md, paddingBottom: space.xl },
});
