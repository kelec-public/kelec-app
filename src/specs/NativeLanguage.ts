import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

/**
 * Langue du téléphone, lue de façon synchrone par languageHandler (Turbo Module, spec du codegen : `codegenConfig` de package.json).
 * Android seulement : android/.../bridge/NativeLanguage.kt. iOS lit SettingsManager.
 */
export interface Spec extends TurboModule {
    /** Code de langue (ex. « fr »). */
    getLanguage(): string;
}

/** null sur iOS et dans les tests (module absent). */
export default function getNativeLanguage(): Spec | null {
    return TurboModuleRegistry.get<Spec>("NativeLanguage") ?? null;
}
