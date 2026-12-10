import type { CodegenTypes, TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

/**
 * Voiture à ouvrir, demandée par Spotlight, une Quick Action (iOS), un raccourci (Android) ou un widget
 * (Turbo Module, spec du codegen : `codegenConfig` de package.json).
 * iOS : ios/Kelec/OpenCarRequestsModule.mm (logique dans OpenCarRequests.swift).
 * Android : android/.../bridge/OpenCarRequests.kt, encore en module « bridge » : pas de `onOpenCarRequested`,
 * il émet l'événement `openCarRequested` sur DeviceEventEmitter.
 */
export interface Spec extends TurboModule {
    /** Le VIN de la dernière demande, null s'il n'y en a pas. Une demande n'est lue qu'une fois. */
    consume(): Promise<string | null>;
    /** Une demande est arrivée (la lire avec consume). */
    readonly onOpenCarRequested: CodegenTypes.EventEmitter<void>;
}

/** null dans les tests (module absent). */
export default function getNativeOpenCarRequests(): Spec | null {
    return TurboModuleRegistry.get<Spec>("OpenCarRequests") ?? null;
}
