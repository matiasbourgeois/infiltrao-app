import React from "react";
import { Text, View, ActivityIndicator, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useHaptics } from "../hooks/useHaptics";
import { GRADIENTS, SHADOWS } from "../constants/theme";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

type Variant = "primary" | "secondary" | "outline" | "danger" | "ghost" | "accent";
type Size = "sm" | "md" | "lg" | "xl";

interface ButtonProps {
    label: string;
    onPress: () => void;
    variant?: Variant;
    size?: Size;
    className?: string;
    labelClassName?: string;
    isLoading?: boolean;
    disabled?: boolean;
    icon?: React.ReactNode;
    accessibilityLabel?: string;
}

const GRADIENT: Record<Variant, readonly [string, string]> = {
    primary: GRADIENTS.primary,
    secondary: GRADIENTS.secondary,
    accent: GRADIENTS.accent,
    danger: ["#EF4444", "#B91C1C"],
    outline: ["transparent", "transparent"],
    ghost: ["transparent", "transparent"],
};

const PADDING: Record<Size, string> = {
    sm: "px-4 py-2",
    md: "px-6 py-3",
    lg: "px-8 py-4",
    xl: "px-10 py-5",
};

const TEXT_SIZE: Record<Size, string> = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-xl",
};

export const Button: React.FC<ButtonProps> = ({
    label,
    onPress,
    variant = "primary",
    size = "md",
    className,
    labelClassName,
    isLoading,
    disabled,
    icon,
    accessibilityLabel,
}) => {
    const haptics = useHaptics();
    const isFlat = variant === "outline" || variant === "ghost";

    const handlePress = () => {
        haptics.light();
        onPress();
    };

    return (
        <Pressable
            onPress={handlePress}
            disabled={disabled || isLoading}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ disabled: !!disabled || !!isLoading }}
            style={({ pressed }) => [
                {
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: disabled || isLoading ? 0.45 : 1,
                },
                // La sombra va acá y no en la vista con `overflow-hidden`, que la
                // recortaría. La clase `shadow-premium` que se usaba antes
                // compilaba a cero declaraciones: los botones nunca tuvieron
                // sombra en ninguna plataforma.
                !isFlat && !disabled ? SHADOWS.premium : null,
            ]}
        >
            <View className={cn("overflow-hidden rounded-2xl", className)}>
                <LinearGradient
                    colors={GRADIENT[variant]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className={cn(
                        "flex-row items-center justify-center",
                        PADDING[size],
                        variant === "outline" && "border-2 border-primary"
                    )}
                >
                    {isLoading ? (
                        <ActivityIndicator color={isFlat ? "#7C3AED" : "white"} />
                    ) : (
                        <View className="flex-row items-center">
                            {/* El `className` sobre un ícono de lucide es un no-op:
                                el margen tiene que ir en un View que lo envuelva. */}
                            {icon && <View className="mr-2">{icon}</View>}
                            <Text
                                className={cn(
                                    "font-black text-center tracking-tight",
                                    TEXT_SIZE[size],
                                    isFlat ? "text-primary" : "text-white",
                                    labelClassName
                                )}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                maxFontSizeMultiplier={1.3}
                            >
                                {label.toUpperCase()}
                            </Text>
                        </View>
                    )}
                </LinearGradient>
            </View>
        </Pressable>
    );
};
