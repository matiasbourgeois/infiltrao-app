import { Platform, TextStyle, ViewStyle } from "react-native";

/**
 * Sistema de diseño.
 *
 * El juego se juega de noche, alrededor de una mesa, con un celular que va
 * pasando de mano en mano. Todo lo de acá sale de esa escena: fondo casi negro
 * para no encandilar en una habitación en penumbra, superficies translúcidas
 * que separan sin sumar color, y un violeta luminoso como único acento.
 *
 * Los valores son números y no clases de utilidad a propósito. La versión
 * anterior usaba NativeWind, y ahí un `className` sobre un componente no
 * registrado se descartaba en silencio: así fue como la app terminó rota en iOS
 * sin que nada avisara. Con StyleSheet, un estilo mal puesto es un error de
 * tipos, no un misterio en tiempo de ejecución.
 */

// ------------------------------------------------------------------- color

export const palette = {
    /** El fondo de la sala: negro con un dejo de índigo, no gris neutro. */
    void: "#08080C",
    ink: "#0D0D14",
    slate: "#14141F",

    /** El acento. Violeta luminoso, que sobre negro respira. */
    violet: "#8B5CF6",
    violetBright: "#A78BFA",
    violetDeep: "#6D28D9",
    violetGlow: "rgba(139, 92, 246, 0.35)",

    /** Sólo para contextos donde no puede delatar un rol. */
    amber: "#FBBF24",
    amberDeep: "#B45309",

    lime: "#34D399",
    limeDeep: "#059669",
    rose: "#FB7185",
    roseDeep: "#BE123C",

    white: "#FFFFFF",
    mist: "#F4F4F7",
    fog: "#BFBFCE",
    smoke: "#9E9EB2",
    shadow: "#3A3A48",
} as const;

export const colors = {
    /** Fondos, del más profundo al más cercano. */
    bg: palette.void,
    bgRaised: palette.ink,

    /** Superficies opacas, para lo que tiene que tapar el fondo. */
    card: "#15151F",
    well: "#0C0C12",

    /** Superficies de vidrio. Se apilan sobre el fondo, no lo reemplazan. */
    surface: "rgba(255, 255, 255, 0.045)",
    surfaceStrong: "rgba(255, 255, 255, 0.08)",
    surfacePressed: "rgba(255, 255, 255, 0.12)",
    hairline: "rgba(255, 255, 255, 0.10)",
    hairlineStrong: "rgba(255, 255, 255, 0.18)",

    /** Texto. */
    text: palette.mist,
    textMuted: palette.fog,
    textFaint: palette.smoke,
    textOnAccent: "#12071F",

    accent: palette.violet,
    accentBright: palette.violetBright,
    accentDeep: palette.violetDeep,
    accentSoft: "rgba(139, 92, 246, 0.16)",
    accentGlow: palette.violetGlow,

    warn: palette.amber,
    warnDeep: palette.amberDeep,
    warnSoft: "rgba(251, 191, 36, 0.16)",

    good: palette.lime,
    goodDeep: palette.limeDeep,
    goodSoft: "rgba(52, 211, 153, 0.16)",

    danger: palette.rose,
    dangerDeep: palette.roseDeep,
    dangerSoft: "rgba(251, 113, 133, 0.16)",

    scrim: "rgba(4, 4, 8, 0.82)",
} as const;

/** Gradientes. Siempre tuplas: LinearGradient exige al menos dos paradas. */
export const gradients = {
    accent: ["#8B5CF6", "#6366F1"] as const,
    accentVivid: ["#B49BFF", "#8B5CF6"] as const,
    warn: ["#FBBF24", "#F59E0B"] as const,
    good: ["#34D399", "#059669"] as const,
    danger: ["#FB7185", "#F43F5E"] as const,
    night: ["#12121C", "#08080C"] as const,
    /** Tarjeta apagada: la de un mazo no elegido, o la carta tapada. */
    dim: ["#1C1C2A", "#101018"] as const,
    // Brillo del vidrio. Más alto que esto y el texto más apagado deja de
    // pasar contraste sobre una tarjeta apoyada en el centro de una mancha.
    glass: ["rgba(255,255,255,0.05)", "rgba(255,255,255,0.015)"] as const,
} as const;

// ---------------------------------------------------------------- espacio

/** Escala de 4. Los saltos son deliberados: no hay 5, 7 ni 9. */
export const space = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
} as const;

export const radius = {
    sm: 10,
    md: 16,
    lg: 22,
    xl: 28,
    xxl: 36,
    pill: 999,
} as const;

/** Mínimo táctil: 48 en Android, 44 en iOS. Usamos el mayor para los dos. */
export const HIT_SIZE = 48;

// ------------------------------------------------------------- tipografía

export const fonts = {
    regular: "Archivo_400Regular",
    semibold: "Archivo_600SemiBold",
    bold: "Archivo_700Bold",
    black: "Archivo_900Black",
} as const;

/**
 * Escala tipográfica.
 *
 * Archivo es de Omnibus-Type, una fundición argentina, y está dibujada pensando
 * en el español: las mayúsculas acentuadas y la ñ no se salen de la caja, que
 * es exactamente lo que necesita una app llena de PALABRAS EN MAYÚSCULA.
 */
export const type = {
    display: {
        fontFamily: fonts.black,
        // La caja de línea de Archivo Black mide 1,088em y la Ó llega a 0,885em:
        // con menos interlineado que eso, Android le corta la tilde por arriba.
        fontSize: 44,
        lineHeight: 49,
        letterSpacing: -1.4,
    },
    title: {
        fontFamily: fonts.black,
        fontSize: 30,
        lineHeight: 34,
        letterSpacing: -0.8,
    },
    heading: {
        fontFamily: fonts.bold,
        fontSize: 21,
        lineHeight: 26,
        letterSpacing: -0.3,
    },
    body: {
        fontFamily: fonts.regular,
        fontSize: 15.5,
        lineHeight: 24,
    },
    bodyStrong: {
        fontFamily: fonts.semibold,
        fontSize: 15.5,
        lineHeight: 24,
    },
    small: {
        fontFamily: fonts.regular,
        fontSize: 13,
        lineHeight: 19,
    },
    /** Rótulos en versalita. El tracking es lo que los hace legibles a 11px. */
    label: {
        fontFamily: fonts.bold,
        fontSize: 11,
        lineHeight: 14,
        letterSpacing: 1.6,
        textTransform: "uppercase" as const,
    },
    button: {
        fontFamily: fonts.bold,
        fontSize: 16,
        lineHeight: 20,
        letterSpacing: 0.4,
    },
    /** Para el cronómetro: cifras que no bailan al cambiar. */
    numeric: {
        fontFamily: fonts.black,
        fontSize: 76,
        lineHeight: 84,
        letterSpacing: -3,
        fontVariant: ["tabular-nums"] as TextStyle["fontVariant"],
    },
} as const;

// -------------------------------------------------------------- elevación

/**
 * Sombras.
 *
 * Sobre un fondo casi negro, una sombra negra no se ve. Lo que da profundidad
 * es el resplandor del acento, así que las "sombras" de acá son en realidad
 * halos de color.
 */
export const elevation = {
    soft: Platform.select<ViewStyle>({
        ios: {
            shadowColor: "#000000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.5,
            shadowRadius: 16,
        },
        default: { elevation: 6 },
    })!,
    glow: Platform.select<ViewStyle>({
        ios: {
            shadowColor: palette.violet,
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.55,
            shadowRadius: 24,
        },
        default: { elevation: 12, shadowColor: palette.violet },
    })!,
    glowWarn: Platform.select<ViewStyle>({
        ios: {
            shadowColor: palette.amber,
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.5,
            shadowRadius: 22,
        },
        default: { elevation: 12, shadowColor: palette.amber },
    })!,
} as const;

// ------------------------------------------------------------------ motion

/**
 * Duraciones y curvas.
 *
 * Una sola escala para toda la app: si cada pantalla inventa su propio timing,
 * el conjunto se siente descoordinado aunque cada parte esté bien.
 */
export const motion = {
    instant: 120,
    quick: 200,
    base: 320,
    slow: 520,
    /** Resorte para lo que reacciona al dedo. */
    spring: { damping: 18, stiffness: 220, mass: 0.9 },
    /** Resorte más suelto, para entradas. */
    springSoft: { damping: 15, stiffness: 130, mass: 1 },
} as const;
