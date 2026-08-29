const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const config = getDefaultConfig(__dirname);

/**
 * Mapea `lucide-react-native/icons/<nombre>` al archivo suelto del ícono.
 *
 * La app usa 34 íconos y el bundle incluía los 1.668 que trae la librería: el
 * 47% de todos los módulos. Metro no hace tree-shaking del barrel, y el deep
 * import directo tampoco sirve porque el `exports` map del paquete lo bloquea y
 * Expo trae `unstable_enablePackageExports` activado.
 *
 * Con esto el bundle pasó de 3.545 a 1.906 módulos y de 4,14 MB a 2,98 MB.
 */
const LUCIDE_ICONS = path.join(__dirname, "node_modules/lucide-react-native/dist/esm/icons");

const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
    const match = moduleName.match(/^lucide-react-native\/icons\/(.+)$/);
    if (match) {
        return { type: "sourceFile", filePath: path.join(LUCIDE_ICONS, `${match[1]}.js`) };
    }
    return (defaultResolve || context.resolveRequest)(context, moduleName, platform);
};

module.exports = withNativeWind(config, {
    input: path.resolve(__dirname, "./global.css"),
});
