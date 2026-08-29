import React from "react";
import { View, ViewProps } from "react-native";
import { MotiView } from "moti";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { SHADOWS } from "../constants/theme";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface CardProps extends ViewProps {
    children: React.ReactNode;
    className?: string;
    animate?: boolean;
    delay?: number;
}

export const Card: React.FC<CardProps> = ({
    children,
    className,
    animate = true,
    delay = 0,
    style,
    ...props
}) => {
    const content = (
        <View
            // El fondo va en las clases, no inline: NativeWind ordena los
            // estilos inline por encima de las clases, así que un
            // `backgroundColor` acá descartaba en silencio cualquier `bg-*` que
            // le pasara quien usa el componente.
            className={cn("bg-white rounded-[32px] p-6 border border-white/20", className)}
            style={[SHADOWS.soft, style]}
            {...props}
        >
            {children}
        </View>
    );

    if (!animate) return content;

    return (
        <MotiView
            from={{ opacity: 0, scale: 0.9, translateY: 20 }}
            animate={{ opacity: 1, scale: 1, translateY: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 100, delay }}
            className="w-full"
        >
            {content}
        </MotiView>
    );
};
