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
        },
    },
]);
