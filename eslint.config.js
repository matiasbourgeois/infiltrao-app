// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
    expoConfig,
    {
        ignores: ["dist/*", "node_modules/*"],
    },
    {
        rules: {
            /**
             * Ésta es la regla que hubiera atrapado el bug del cronómetro.
             *
             * El intervalo dependía de `timerSeconds` y se re-armaba en cada
             * tick, y usaba `haptics` sin declararlo. Va como error, no como
             * warning, para que no se vuelva ruido de fondo.
             */
            "react-hooks/exhaustive-deps": "error",

            /**
             * Los íconos se importan de a uno por una regla de resolución en
             * metro.config.js, que ESLint no conoce. TypeScript sí los resuelve,
             * vía la declaración wildcard en types/lucide-icons.d.ts.
             */
            "import/no-unresolved": ["error", { ignore: ["^lucide-react-native/icons/"] }],

            /**
             * Nada de cuadros de diálogo del sistema.
             *
             * `Alert.alert` dibuja el diálogo blanco de Material, con la
             * tipografía de Google, en el medio de una app negra con tipografía
             * propia — y justo en los momentos que más importan: abandonar la
             * partida, borrar un mazo, pasar sin arriesgar. Lo mismo el toast de
             * Android. El reemplazo es `useDialog()` de ui/Dialog.
             *
             * Va como regla y no como grep en un test porque ya se me escapó una
             * vez: en el rediseño busqué a mano sólo en `app/` y en `ui/`, y
             * quedó vivo en `hooks/`.
             */
            "no-restricted-imports": [
                "error",
                {
                    paths: [
                        {
                            name: "react-native",
                            importNames: ["Alert", "ToastAndroid"],
                            message: "Usá useDialog() de ui/Dialog: los diálogos del sistema rompen el diseño.",
                        },
                    ],
                },
            ],
        },
    },
]);
