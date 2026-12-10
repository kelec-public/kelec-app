import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

/**
 * Autoremplissage Android du formulaire de connexion (Turbo Module, spec du codegen : `codegenConfig` de package.json).
 * Android seulement : android/.../modules/autofill/AutofillModule.kt.
 */
export interface Spec extends TurboModule {
    /** `tag` : findNodeHandle du champ qui prend le focus. */
    notifyViewEntered(tag: number): void;
    commit(): void;
    cancel(): void;
}

/** null sur iOS et dans les tests (module absent). */
export default function getNativeAutofillModule(): Spec | null {
    return TurboModuleRegistry.get<Spec>("AutofillModule") ?? null;
}
