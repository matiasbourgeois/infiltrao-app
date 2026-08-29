import React from "react";
import { View, Text } from "react-native";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

type Variant = "primary" | "secondary" | "success" | "warning" | "danger" | "info";

interface BadgeProps {
    label: string;
    variant?: Variant;
    size?: "sm" | "md";
    className?: string;
    textClassName?: string;
}

/**
 * Fondo y color de texto van separados a propósito.
 *
 * Antes las dos cosas iban en el mismo string, aplicado al `View`. En React
 * Native el color no se hereda de un `View` a un `Text`, así que sólo la
 * variante `primary` —que estaba caso-especializada— mostraba bien la etiqueta;
 * el resto quedaban en negro sobre su fondo de color.
 */
const SURFACE: Record<Variant, string> = {
    info: "bg-blue-50 border border-blue-100",
    success: "bg-green-50 border border-green-100",
    warning: "bg-yellow-50 border border-yellow-100",
    danger: "bg-red-50 border border-red-100",
    primary: "bg-primary/10 border border-primary/20",
    secondary: "bg-secondary/10 border border-secondary/20",
};

const LABEL: Record<Variant, string> = {
    info: "text-blue-600",
    success: "text-green-600",
    warning: "text-yellow-700",
    danger: "text-red-600",
    primary: "text-primary",
    secondary: "text-secondary-dark",
};

export const Badge: React.FC<BadgeProps> = ({
    label,
    variant = "primary",
    size = "md",
    className,
    textClassName,
}) => {
    const isSmall = size === "sm";

    return (
        <View className={cn(isSmall ? "px-2.5 py-1" : "px-4 py-1.5", "rounded-full", SURFACE[variant], className)}>
            <Text
                className={cn(
                    isSmall ? "text-[10px]" : "text-[11px]",
                    "font-black uppercase tracking-widest",
                    LABEL[variant],
                    textClassName
                )}
                numberOfLines={1}
            >
                {label}
            </Text>
        </View>
    );
};
