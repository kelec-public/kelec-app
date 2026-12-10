import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

/**
 * Stockage partagé avec les widgets, l'intent Siri et la montre (Turbo Module, spec du codegen : `codegenConfig` de package.json).
 * iOS : ios/Kelec/RNSharedWidgetModule.mm (logique dans RNSharedWidget.swift).
 * Android : android/.../bridge/RNSharedWidget.kt, encore en module « bridge » (même API).
 * Ne pas renommer le module ni les méthodes : les deux plateformes doivent garder les mêmes noms.
 */
export interface Spec extends TurboModule {
    setData(key: string, value: string): Promise<void>;
    /** null si la clé est absente. */
    getData(key: string): Promise<string | null>;
    setCryptedData(key: string, value: string): Promise<void>;
    /** null si l'élément est absent ou vide. */
    getCryptedData(key: string): Promise<string | null>;
    clearCryptedData(key: string): Promise<void>;
    refreshWidgets(): Promise<void>;
}

/** null dans les tests (module absent). */
export default function getNativeRNSharedWidget(): Spec | null {
    return TurboModuleRegistry.get<Spec>("RNSharedWidget") ?? null;
}
