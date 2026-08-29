/**
 * Los íconos se importan de a uno para no meter los 1.668 en el bundle
 * (ver metro.config.js). TypeScript no puede resolver esas rutas por su cuenta
 * porque el `exports` map del paquete no las expone, así que las declaramos.
 */
declare module "lucide-react-native/icons/*" {
    import type { LucideIcon } from "lucide-react-native";
    const Icon: LucideIcon;
    export default Icon;
}
