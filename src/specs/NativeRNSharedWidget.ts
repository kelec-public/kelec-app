import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

/**
 * Stockage partagé avec les widgets, l'intent Siri et la montre, et hachage SHA-256 (PKCE de la connexion Nissan) (Turbo Module, spec du codegen : `codegenConfig` de package.json).
 * iOS : ios/Kelec/RNSharedWidgetModule.mm (logique dans RNSharedWidget.swift). Android : android/.../bridge/RNSharedWidget.kt.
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
    /** SHA-256 of `value` (UTF-8), in base64url without padding. Synchronous. */
    sha256Base64Url(value: string): string;
}

/** null dans les tests (module absent). */
export default function getNativeRNSharedWidget(): Spec | null {
    return TurboModuleRegistry.get<Spec>("RNSharedWidget") ?? null;
}
