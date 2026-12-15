import { Tariff } from "./Tariff";

/**
 * Profil de recharge d'une voiture : un lieu où elle se recharge (domicile, borne publique, travail…),
 * avec ses propres tarifs, ou un prix qui change à chaque recharge (saisi sur la charge).
 */
export type ChargeProfile = {
    id: string;
    /**
     * Nom saisi par l'utilisateur. Absent : nom traduit d'un profil de départ (`HOME_PROFILE_ID`, `OUTSIDE_PROFILE_ID`),
     * tant qu'il n'a pas été renommé.
     */
    name?: string;
    /** Nom d'une icône MaterialIcons, parmi `CHARGE_PROFILE_ICONS`. */
    icon: string;
    /** Prix différent à chaque recharge (ex. borne publique) : pas de tarif, le prix payé se saisit sur la charge. */
    variablePrice?: boolean;
    /** Tarifs du profil, triés par date de début (ignorés quand le prix est variable). */
    tariffs: Tariff[];
};

/** Profil de départ : les tarifs de la maison (ceux enregistrés avant les profils). C'est le profil par défaut. */
export const HOME_PROFILE_ID = 'home';
/** Profil de départ : recharge à l'extérieur, au prix variable. */
export const OUTSIDE_PROFILE_ID = 'outside';

/** Clé de traduction du nom des profils de départ, tant qu'ils ne sont pas renommés. */
const DEFAULT_NAME_KEYS: Record<string, string> = {
    [HOME_PROFILE_ID]: 'chargeProfileHome',
    [OUTSIDE_PROFILE_ID]: 'chargeProfileOutside',
};

/** Icônes proposées pour un profil (noms MaterialIcons). */
export const CHARGE_PROFILE_ICONS = [
    'house', 'ev-station', 'work', 'apartment', 'home-work', 'cottage',
    'local-parking', 'store', 'shopping-cart', 'hotel', 'beach-access', 'solar-power',
] as const;

/** Profils d'une voiture qui n'en a pas encore enregistré : la maison (avec ses tarifs) et l'extérieur (prix variable). */
export function defaultProfiles(homeTariffs: Tariff[]): ChargeProfile[] {
    return [
        { id: HOME_PROFILE_ID, icon: 'house', tariffs: homeTariffs },
        { id: OUTSIDE_PROFILE_ID, icon: 'ev-station', variablePrice: true, tariffs: [] },
    ];
}

/** Le profil par défaut (le premier) : celui des charges qui n'ont pas de profil choisi. */
export function defaultProfile(profiles: ChargeProfile[]): ChargeProfile | undefined {
    return profiles[0];
}

/** Profil de cet id, ou le profil par défaut (pas d'id, ou profil supprimé depuis). */
export function findProfile(profiles: ChargeProfile[], id: string | null | undefined): ChargeProfile | undefined {
    return profiles.find(profile => profile.id === id) ?? defaultProfile(profiles);
}

/** Tarifs à appliquer avec ce profil : aucun quand le prix est variable. */
export function profileTariffs(profile: ChargeProfile | undefined): Tariff[] {
    return !profile || profile.variablePrice ? [] : profile.tariffs;
}

/** Au moins un profil a un tarif : un coût peut être calculé. */
export function hasAnyTariff(profiles: ChargeProfile[]): boolean {
    return profiles.some(profile => profileTariffs(profile).length > 0);
}

/** Nom affiché du profil. `t` traduit une clé. */
export function profileName(profile: Pick<ChargeProfile, 'id' | 'name'>, t: (key: string) => string): string {
    if (profile.name) return profile.name;
    const key = DEFAULT_NAME_KEYS[profile.id];
    return key ? t(key) : '';
}

/** Nom à enregistrer : absent pour un profil de départ qui garde son nom traduit (il suit alors la langue de l'app). */
export function nameToStore(id: string, name: string, t: (key: string) => string): string | undefined {
    const trimmed = name.trim();
    const key = DEFAULT_NAME_KEYS[id];
    return key && trimmed === t(key) ? undefined : trimmed;
}

/** Copie des profils où celui-ci remplace le profil de même id, ou s'ajoute à la fin. */
export function withProfile(profiles: ChargeProfile[], profile: ChargeProfile): ChargeProfile[] {
    return profiles.some(other => other.id === profile.id)
        ? profiles.map(other => other.id === profile.id ? profile : other)
        : [...profiles, profile];
}
