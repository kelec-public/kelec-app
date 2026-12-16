import { ItemsLayout } from "../models/ChargesHistoryLayout";

/**
 * Liste d'éléments lue du stockage, rendue valide : identifiants inconnus et doublons retirés,
 * éléments absents (ajoutés depuis à l'app) remis à leur place par défaut, masqués s'ils le sont par défaut (`hiddenByDefault`).
 */
export function normalizeItems<T extends string>(stored: unknown, all: readonly T[], hiddenByDefault: readonly T[] = []): ItemsLayout<T> {
    const isKnown = (value: unknown): value is T => typeof value === 'string' && (all as readonly string[]).includes(value);
    const unique = (values: unknown): T[] => {
        const known = (Array.isArray(values) ? values : []).filter(isKnown);
        return known.filter((id, index) => known.indexOf(id) === index);
    };
    const { order, hidden } = (typeof stored === 'object' && stored !== null ? stored : {}) as { order?: unknown; hidden?: unknown };
    const next = unique(order);
    const nextHidden = unique(hidden);
    all.forEach((id, defaultIndex) => {
        if (next.includes(id)) return;
        if (hiddenByDefault.includes(id) && !nextHidden.includes(id)) nextHidden.push(id);
        // juste après l'élément qui le précède par défaut (ou en tête)
        const previous = all.slice(0, defaultIndex).reverse().find(other => next.includes(other));
        next.splice(previous === undefined ? 0 : next.indexOf(previous) + 1, 0, id);
    });
    return { order: next, hidden: nextHidden };
}

/** Éléments affichés, dans l'ordre : ni masqués, ni absents (`available`, par défaut tous). */
export function visibleItems<T extends string>(layout: ItemsLayout<T>, available?: readonly T[]): T[] {
    return layout.order.filter(id => !layout.hidden.includes(id) && (available === undefined || available.includes(id)));
}

/**
 * Déplace l'élément `id` à la position `toIndex` parmi `shown` (les éléments proposés à l'utilisateur, dans l'ordre).
 * Les autres éléments (non proposés) gardent leur place dans l'ordre complet.
 */
export function moveItem<T extends string>(order: readonly T[], shown: readonly T[], id: T, toIndex: number): T[] {
    if (!shown.includes(id)) return [...order];
    const moved = shown.filter(other => other !== id);
    moved.splice(Math.max(0, Math.min(toIndex, moved.length)), 0, id);
    let next = 0;
    return order.map(other => shown.includes(other) ? moved[next++] : other);
}

export function setItemVisible<T extends string>(layout: ItemsLayout<T>, id: T, visible: boolean): ItemsLayout<T> {
    const hidden = layout.hidden.filter(other => other !== id);
    return { ...layout, hidden: visible ? hidden : [...hidden, id] };
}

/** Les éléments proposés (`shown`) sont affichés et dans l'ordre par défaut (`all`). */
export function isDefaultItems<T extends string>(layout: ItemsLayout<T>, all: readonly T[], shown: readonly T[] = all): boolean {
    const order = layout.order.filter(id => shown.includes(id));
    const byDefault = all.filter(id => shown.includes(id));
    return order.every((id, index) => id === byDefault[index]) && !layout.hidden.some(id => shown.includes(id));
}
