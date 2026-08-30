const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

/**
 * Mapea "lucide-react-native/icons/<nombre>" al archivo suelto del ícono.
 *
 * La app usa unas decenas de íconos y el bundle incluía los 1.668 que trae la
 * librería: casi la mitad de todos los módulos. Metro no hace tree-shaking del
 * barrel, y el deep import directo tampoco sirve porque el exports map del
 * paquete lo bloquea y Expo trae unstable_enablePackageExports activado.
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

module.exports = config;
