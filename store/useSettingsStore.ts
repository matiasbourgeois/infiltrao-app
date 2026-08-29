import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
    hapticsEnabled: boolean;
    /** Filtra del sorteo las palabras marcadas como no aptas para toda la mesa. */
    familyMode: boolean;
    /** Ya vio el tutorial de primer uso. */
    hasSeenIntro: boolean;

    toggleHaptics: () => void;
    toggleFamilyMode: () => void;
    markIntroSeen: () => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            hapticsEnabled: true,
            familyMode: false,
            hasSeenIntro: false,

            toggleHaptics: () => set((state) => ({ hapticsEnabled: !state.hapticsEnabled })),
            toggleFamilyMode: () => set((state) => ({ familyMode: !state.familyMode })),
            markIntroSeen: () => set({ hasSeenIntro: true }),
        }),
        {
            // La clave vieja era 'sota-settings-storage', del nombre anterior de
            // la app. Renombrarla descarta los ajustes guardados, que en un v1
            // sin publicar no le cuesta nada a nadie.
            name: 'infiltrao-settings',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
