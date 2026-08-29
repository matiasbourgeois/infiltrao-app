import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useSettingsStore } from '../store/useSettingsStore';

// El objeto vive a nivel de módulo: no depende de nada de React, así que
// devolver identidades nuevas en cada render sólo agrega ruido a los arrays
// de dependencias de los efectos que lo usan.
//
// Leemos el ajuste con getState() en vez de suscribirnos a propósito: el valor
// sólo se consume dentro de handlers, así que una suscripción agregaría
// re-renders sin cambiar el comportamiento.
const isEnabled = () =>
    Platform.OS !== 'web' && useSettingsStore.getState().hapticsEnabled;

const impact = (style: Haptics.ImpactFeedbackStyle) => () => {
    if (isEnabled()) Haptics.impactAsync(style);
};

const notify = (type: Haptics.NotificationFeedbackType) => () => {
    if (isEnabled()) Haptics.notificationAsync(type);
};

export const haptics = {
    light: impact(Haptics.ImpactFeedbackStyle.Light),
    medium: impact(Haptics.ImpactFeedbackStyle.Medium),
    heavy: impact(Haptics.ImpactFeedbackStyle.Heavy),
    success: notify(Haptics.NotificationFeedbackType.Success),
    error: notify(Haptics.NotificationFeedbackType.Error),
    warning: notify(Haptics.NotificationFeedbackType.Warning),
};

export type HapticsApi = typeof haptics;

export const useHaptics = (): HapticsApi => haptics;
