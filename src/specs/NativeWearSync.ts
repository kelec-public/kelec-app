import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

/**
 * Synchro avec la montre Wear OS (Turbo Module, spec du codegen : `codegenConfig` de package.json).
 * Android seulement : android/.../bridge/WearSync.kt. iOS passe par react-native-watch-connectivity.
 */
export interface Spec extends TurboModule {
    /** Écrit le DataItem de la synchro (compte sans mot de passe, préférences, sessions Renault, mots de passe Hyundai). */
    sync(account: string, appPreferences: string, cookieValues: string, passwords: string): Promise<void>;
}

/** null sur iOS et dans les tests (module absent). */
export default function getNativeWearSync(): Spec | null {
    return TurboModuleRegistry.get<Spec>("WearSync") ?? null;
}
