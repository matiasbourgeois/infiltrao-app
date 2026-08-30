module.exports = function (api) {
    api.cache(true);
    return {
        presets: ["babel-preset-expo"],
        // Reanimated 4 mueve su plugin a react-native-worklets.
        plugins: ["react-native-worklets/plugin"],
    };
};
