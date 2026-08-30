import { useEffect, useState } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, Line, Rect, RadialGradient, Stop } from "react-native-svg";
import Animated, {
    cancelAnimation,
    Easing,
    interpolate,
    ReduceMotion,
    type SharedValue,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
    ZoomIn,
} from "react-native-reanimated";
import Fingerprint from "lucide-react-native/icons/fingerprint-pattern";
import { Text } from "./Text";
import { colors, elevation, gradients, radius, space } from "../theme/tokens";

/**
 * La carta que cada jugador destapa para ver qué le tocó.
 *
 * Es el único momento en que la app tiene algo que esconder, así que se lleva
 * casi todo el presupuesto de efectos del juego: un lector de huella que late,
 * barre y hace ping, y la carta girando sobre su eje al desbloquearse.
 *
 * Las dos caras reveladas —Pueblo e Infiltrao— son idénticas en color, forma,
 * ícono, tamaño y tiempos. Lo único distinto es lo que dice el panel del medio.
 * Desde el otro lado de la mesa no se lee el texto: se lee la forma, el color y
 * el movimiento, así que ésos tienen que ser los mismos para todos.
 */

/** El diámetro del lector cuando hay lugar de sobra. */
const SCANNER_MAX = 168;
/** Cuántos anillos salen expandiéndose. */
const PINGS = [0, 1, 2];
const PING_CYCLE = 2600;
/** Separación entre las líneas de la trama de escáner. */
const SCANLINE_GAP = 10;
/** Lo que tarda la carta en volver a taparse. */
const CLOSE_MS = 300;

export interface RevealCardProps {
    revealed: boolean;
    onReveal: () => void;
    isImpostor: boolean;
    secretWord: string | null;
}

export function RevealCard({ revealed, onReveal, isImpostor, secretWord }: RevealCardProps) {
    /**
     * Mientras la carta está tapada, el rol no existe en la pantalla.
     *
     * Con las dos caras montadas todo el tiempo, la de atrás quedaba invisible
     * pero presente: un lector de pantalla la lee igual, y ahí el secreto se
     * cuenta solo. Se monta al empezar a girar y se desmonta recién cuando
     * terminó de cerrarse, para que el giro de vuelta tenga qué mostrar.
     */
    const [roleMounted, setRoleMounted] = useState(revealed);

    useEffect(() => {
        if (revealed) {
            setRoleMounted(true);
            return;
        }
        const timeout = setTimeout(() => setRoleMounted(false), CLOSE_MS);
        return () => clearTimeout(timeout);
    }, [revealed]);

    /** 0 tapada, 1 revelada. Maneja el giro y el cambio de cara. */
    const flip = useSharedValue(0);
    /** El fogonazo del desbloqueo. */
    const flash = useSharedValue(0);

    useEffect(() => {
        if (revealed) {
            // Retrocede un poco antes de girar: la carta toma envión.
            flip.value = withSequence(
                withTiming(-0.06, { duration: 130, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }),
                withSpring(1, { damping: 15, stiffness: 88, mass: 1.1, reduceMotion: ReduceMotion.System })
            );
            flash.value = withSequence(
                withTiming(1, { duration: 130, reduceMotion: ReduceMotion.System }),
                withTiming(0, { duration: 420, reduceMotion: ReduceMotion.System })
            );
        } else {
            // Al volver a tapar no hay envión ni fogonazo: es un paso atrás, no
            // un momento. Se cierra y ya.
            flip.value = withTiming(0, { duration: CLOSE_MS, reduceMotion: ReduceMotion.System });
            flash.value = 0;
        }
    }, [revealed, flip, flash]);

    const containerStyle = useAnimatedStyle(() => ({
        transform: [
            { perspective: 1200 },
            { rotateY: `${flip.value * 180}deg` },
            // Se hunde un poco en el medio del giro, como si se despegara.
            { scale: 1 - 0.07 * Math.sin(Math.min(Math.max(flip.value, 0), 1) * Math.PI) },
        ],
    }));

    /**
     * El cambio de cara va por opacidad, no por `backfaceVisibility`.
     *
     * En Android esa propiedad mira la rotación *propia* de la vista y no la
     * acumulada con la de sus padres. La cara de atrás lleva su propio
     * `rotateY: 180deg` —el que la desespeja para que el texto no salga en
     * espejo—, así que Android la daba por dada vuelta y la escondía siempre:
     * al destapar la carta no se veía nada, sólo el botón de pasar el celu.
     */
    const coverStyle = useAnimatedStyle(() => ({ opacity: flip.value < 0.5 ? 1 : 0 }));
    const roleStyle = useAnimatedStyle(() => ({ opacity: flip.value < 0.5 ? 0 : 1 }));
    const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.6 }));

    return (
        <Animated.View style={[styles.wrap, containerStyle]}>
            <Animated.View
                testID="reveal-cover"
                style={[StyleSheet.absoluteFill, coverStyle]}
                // Con la carta dada vuelta, el lector de pantalla no tiene que
                // seguir ofreciendo "revelar mi rol".
                accessibilityElementsHidden={revealed}
                importantForAccessibility={revealed ? "no-hide-descendants" : "auto"}
            >
                <Cover onReveal={onReveal} idle={!revealed} />
            </Animated.View>

            <Animated.View
                testID="reveal-role"
                style={[StyleSheet.absoluteFill, styles.backFace, roleStyle]}
                pointerEvents="none"
                accessibilityElementsHidden={!revealed}
                importantForAccessibility={revealed ? "auto" : "no-hide-descendants"}
            >
                {roleMounted ? <RoleFace isImpostor={isImpostor} secretWord={secretWord} /> : null}
            </Animated.View>

            {/* El fogonazo va por encima de las dos caras, no adentro de una. */}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, flashStyle]} />
        </Animated.View>
    );
}

/** La cara tapada: el lector de huella. */
function Cover({ onReveal, idle }: { onReveal: () => void; idle: boolean }) {
    /**
     * El lector se dibuja del tamaño del hueco que le queda.
     *
     * Con un diámetro fijo, en pantallas cortas —o con la fuente del sistema en
     * grande— el texto de abajo no entraba y quedaba recortado. Se mide el hueco
     * en vez de estimarlo a partir del alto de la carta: es lo mismo pero sin
     * arrastrar el error de todos los márgenes de por medio.
     */
    const [slot, setSlot] = useState(0);
    const size = Math.max(96, Math.min(SCANNER_MAX, Math.floor(slot)));

    const onSlotLayout = (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSlot(Math.min(width, height));
    };

    /**
     * El tamaño de la carta, para dibujar el fondo con números y no con "100%".
     *
     * Con porcentajes, react-native-svg los resuelve contra un ancho que no
     * conoce —el `<Svg>` no tiene medida propia, sólo un estilo que lo estira—,
     * y las líneas terminaban cortadas antes del borde derecho: quedaba una
     * franja vacía adentro del cuadro.
     */
    const [box, setBox] = useState({ width: 0, height: 0 });

    const onCoverLayout = (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setBox({ width, height });
    };

    /** Late. Es lo que hace que el lector parezca encendido y esperando. */
    const breath = useSharedValue(0);
    /** La línea que barre la huella de arriba abajo. */
    const sweep = useSharedValue(0);
    /** Los dos anillos que giran, uno para cada lado. */
    const spin = useSharedValue(0);
    /** El texto de abajo, que respira más lento que el lector. */
    const hint = useSharedValue(0);
    /** Los pings concéntricos, desfasados entre sí. */
    const ping0 = useSharedValue(0);
    const ping1 = useSharedValue(0);
    const ping2 = useSharedValue(0);

    useEffect(() => {
        const pings = [ping0, ping1, ping2];

        // Con la carta revelada, esta cara queda invisible: no tiene sentido que
        // siga animando por detrás.
        if (!idle) {
            [breath, sweep, spin, hint, ...pings].forEach(cancelAnimation);
            return;
        }

        const loop = (duration: number, reverse: boolean, easing = Easing.inOut(Easing.quad)) =>
            withRepeat(withTiming(1, { duration, easing, reduceMotion: ReduceMotion.System }), -1, reverse);

        breath.value = loop(1900, true);
        hint.value = loop(1300, true);
        sweep.value = loop(2400, false, Easing.inOut(Easing.cubic));
        spin.value = loop(16000, false, Easing.linear);
        pings.forEach((ping, i) => {
            ping.value = withDelay((PING_CYCLE / PINGS.length) * i, loop(PING_CYCLE, false, Easing.out(Easing.quad)));
        });
    }, [idle, breath, sweep, spin, hint, ping0, ping1, ping2]);

    const printStyle = useAnimatedStyle(() => ({
        transform: [{ scale: 1 + breath.value * 0.05 }],
        opacity: 0.88 + breath.value * 0.12,
    }));

    const sweepStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: interpolate(sweep.value, [0, 1], [-size / 2, size / 2]) }],
        opacity: interpolate(sweep.value, [0, 0.12, 0.88, 1], [0, 1, 1, 0]),
    }));

    const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
    const counterSpinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * -360}deg` }] }));
    const hintStyle = useAnimatedStyle(() => ({ opacity: 0.5 + hint.value * 0.5 }));

    return (
        <Pressable
            onPress={onReveal}
            accessibilityRole="button"
            accessibilityLabel="Revelar mi rol"
            style={({ pressed }) => [styles.cover, pressed && styles.coverPressed]}
            onLayout={onCoverLayout}
        >
            <LinearGradient colors={gradients.dim} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />

            {/* Resplandor y trama de líneas: el fondo del lector. */}
            {box.width > 0 ? (
                // El SVG va envuelto en vez de estirado con `absoluteFill`:
                // `Svg` mete `width`/`height` en su propio estilo, y mezclarlos
                // con los cuatro bordes en cero deja el tamaño a criterio del
                // layout. Acá las medidas son las que se midieron, y nada más.
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <Svg width={box.width} height={box.height}>
                        <Defs>
                            <RadialGradient
                                id="reveal-glow"
                                cx={box.width / 2}
                                cy={box.height * 0.42}
                                r={Math.max(box.width, box.height) * 0.62}
                                gradientUnits="userSpaceOnUse"
                            >
                                <Stop offset="0" stopColor={colors.accent} stopOpacity="0.34" />
                                <Stop offset="0.5" stopColor={colors.accent} stopOpacity="0.08" />
                                <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
                            </RadialGradient>
                        </Defs>
                        <Rect x={0} y={0} width={box.width} height={box.height} fill="url(#reveal-glow)" />
                        {Array.from({ length: Math.ceil(box.height / SCANLINE_GAP) }, (_, i) => (
                            <Line
                                key={i}
                                x1={0}
                                x2={box.width}
                                y1={i * SCANLINE_GAP + 4}
                                y2={i * SCANLINE_GAP + 4}
                                stroke={colors.text}
                                strokeOpacity={0.035}
                                strokeWidth={1}
                            />
                        ))}
                    </Svg>
                </View>
            ) : null}

            <View style={styles.scannerSlot} onLayout={onSlotLayout}>
                {slot > 0 ? (
                    <View style={[styles.scanner, { width: size, height: size }]}>
                        {PINGS.map((i) => (
                            <Ping key={i} progress={[ping0, ping1, ping2][i]} size={size} />
                        ))}

                        <Animated.View style={[styles.ring, spinStyle]} pointerEvents="none">
                            <Svg width={size} height={size}>
                                <Circle
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={size / 2 - 2}
                                    stroke={colors.accentBright}
                                    strokeOpacity={0.5}
                                    strokeWidth={1.5}
                                    strokeDasharray="14 10"
                                    fill="none"
                                />
                            </Svg>
                        </Animated.View>

                        <Animated.View style={[styles.ring, counterSpinStyle]} pointerEvents="none">
                            <Svg width={size} height={size}>
                                <Circle
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={size / 2 - 16}
                                    stroke={colors.accent}
                                    strokeOpacity={0.28}
                                    strokeWidth={1}
                                    strokeDasharray="2 12"
                                    fill="none"
                                />
                            </Svg>
                        </Animated.View>

                        <Animated.View style={printStyle}>
                            <Fingerprint size={Math.round(size * 0.55)} color={colors.accentBright} strokeWidth={1.4} />
                        </Animated.View>

                        {/* La línea de barrido, recortada al área del lector. */}
                        <View style={[styles.sweepClip, { borderRadius: size / 2 }]} pointerEvents="none">
                            <Animated.View style={[styles.sweep, sweepStyle]}>
                                <LinearGradient
                                    colors={["rgba(167,139,250,0)", "rgba(167,139,250,0.9)", "rgba(167,139,250,0)"]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={StyleSheet.absoluteFill}
                                />
                            </Animated.View>
                        </View>
                    </View>
                ) : null}
            </View>

            <Text variant="title" center style={styles.coverTitle}>
                TOCÁ PARA{"\n"}REVELAR
            </Text>

            <Animated.View style={[styles.coverBadge, hintStyle]}>
                <Text variant="label" tone="accent">
                    Sólo vos podés ver esto
                </Text>
            </Animated.View>
        </Pressable>
    );
}

/** Un anillo que sale del centro y se desvanece. */
function Ping({ progress, size }: { progress: SharedValue<number>; size: number }) {
    const style = useAnimatedStyle(() => ({
        transform: [{ scale: interpolate(progress.value, [0, 1], [0.42, 1.55]) }],
        opacity: interpolate(progress.value, [0, 0.1, 1], [0, 0.5, 0]),
    }));
    return <Animated.View pointerEvents="none" style={[styles.ping, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

/**
 * La cara revelada.
 *
 * Antes el Infiltrao leía "NO TENÉS", que dice lo que te falta pero no quién
 * sos. Ahora el panel dice el rol, y el rótulo de arriba es el mismo para los
 * dos para que la carta no cambie de forma según lo que te tocó.
 */
function RoleFace({ isImpostor, secretWord }: { isImpostor: boolean; secretWord: string | null }) {
    /**
     * El brillo que cruza la carta apenas se da vuelta.
     *
     * Se monta junto con la cara, o sea al empezar el giro: el retraso lo hace
     * caer justo cuando la carta pasa el perfil y se ve de nuevo. Sin esto, el
     * premio del desbloqueo aparecía sin celebrarse.
     */
    const shine = useSharedValue(0);
    const { width } = useWindowDimensions();

    useEffect(() => {
        shine.value = withDelay(
            240,
            withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System })
        );
    }, [shine]);

    const shineStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: interpolate(shine.value, [0, 1], [-width, width]) }, { rotate: "18deg" }],
        opacity: interpolate(shine.value, [0, 0.15, 0.85, 1], [0, 1, 1, 0]),
    }));

    return (
        <View style={[styles.role, elevation.glow]}>
            <LinearGradient
                colors={gradients.accentVivid}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <LinearGradient
                colors={["rgba(255,255,255,0.18)", "rgba(255,255,255,0)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
            />

            <Animated.View pointerEvents="none" style={[styles.shine, shineStyle]}>
                <LinearGradient
                    colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.38)", "rgba(255,255,255,0)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                />
            </Animated.View>

            <View style={styles.roleBody}>
                <View style={styles.roleIcon}>
                    <Fingerprint size={36} color={colors.textOnAccent} />
                </View>

                <Text variant="label" tone="onAccent" center style={styles.roleLabel}>
                    Esto te tocó
                </Text>

                <Animated.View
                    style={styles.wordWell}
                    entering={ZoomIn.delay(300).springify().damping(14).mass(0.8).reduceMotion(ReduceMotion.System)}
                >
                    <Text variant="title" tone="accent" center numberOfLines={1} adjustsFontSizeToFit style={styles.word}>
                        {isImpostor ? "SOS EL INFILTRAO" : secretWord?.toUpperCase()}
                    </Text>
                </Animated.View>

                {/*
                 * El texto es el mismo para los dos roles, a propósito.
                 *
                 * Con textos distintos, aunque la caja tenga alto fijo, cada uno
                 * caía en distinta cantidad de líneas según el ancho de pantalla
                 * y el tamaño de fuente del sistema: la masa de texto terminaba
                 * delatando el rol desde el otro lado de la mesa. La regla que
                 * explica es la misma para todos, así que no hace falta que
                 * difieran. Lo único que cambia es el panel de arriba.
                 */}
                <View style={styles.roleNote}>
                    <Text variant="small" tone="onAccent" center numberOfLines={5} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
                        En tu turno decí una palabra relacionada con la clave, pero no tan obvia. Al Infiltrao que caiga
                        le queda una última chance de arriesgarla.
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    // Ocupa el hueco que le deje la pantalla, con un techo: las dos caras van
    // superpuestas en absoluto, así que el alto lo tiene que fijar el contenedor.
    wrap: { width: "100%", flex: 1, maxHeight: 420 },
    // Los 180° propios se suman a los del contenedor: 360, o sea derecha. Sin
    // esto la cara revelada saldría en espejo.
    backFace: { transform: [{ rotateY: "180deg" }] },
    flash: { backgroundColor: colors.accentBright, borderRadius: radius.xxl },

    cover: {
        flex: 1,
        borderRadius: radius.xxl,
        overflow: "hidden",
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.hairlineStrong,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: space.xl,
        paddingHorizontal: space.xl,
        // El fondo define el contorno del que Android saca la sombra: sin esto
        // el resplandor sale cuadrado detrás de un borde redondeado.
        backgroundColor: colors.card,
    },
    coverPressed: { opacity: 0.9 },

    // El lector se lleva el alto que sobre; el texto de abajo es fijo.
    scannerSlot: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
    scanner: { alignItems: "center", justifyContent: "center" },
    ring: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
    ping: { position: "absolute", borderWidth: 1.5, borderColor: colors.accentBright },
    sweepClip: { ...StyleSheet.absoluteFillObject, overflow: "hidden" },
    sweep: { position: "absolute", left: 0, right: 0, top: "50%", height: 3 },

    coverTitle: { marginTop: space.lg, lineHeight: 34 },
    coverBadge: {
        marginTop: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.accentSoft,
    },

    role: {
        flex: 1,
        borderRadius: radius.xxl,
        overflow: "hidden",
        backgroundColor: colors.accentDeep,
    },
    roleBody: { padding: space.xl, alignItems: "center", justifyContent: "center", flex: 1 },
    roleIcon: {
        width: 64,
        height: 64,
        borderRadius: radius.pill,
        backgroundColor: "rgba(0,0,0,0.16)",
        alignItems: "center",
        justifyContent: "center",
    },
    roleLabel: { marginTop: space.md, marginBottom: space.md },
    wordWell: {
        alignSelf: "stretch",
        backgroundColor: colors.well,
        borderRadius: radius.lg,
        paddingHorizontal: space.lg,
        alignItems: "center",
        justifyContent: "center",
        height: 84,
    },
    // Más ancha que la carta y en diagonal: así el brillo la cruza entera.
    shine: { position: "absolute", top: -60, bottom: -60, width: 120 },
    // El interlineado va explícito: heredaba el de `title` (34), que para 32px
    // queda por debajo de la caja de línea y corta las tildes.
    word: { fontSize: 32, lineHeight: 36 },
    roleNote: {
        alignSelf: "stretch",
        marginTop: space.md,
        // Absorbe el alto que sobre. Es el único bloque que puede: el texto es
        // idéntico para los dos roles, así que estirarlo no delata nada.
        flex: 1,
        justifyContent: "center",
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        backgroundColor: "rgba(0,0,0,0.16)",
    },
});
