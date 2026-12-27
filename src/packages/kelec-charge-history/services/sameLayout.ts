const compareText = (a: unknown, b: unknown): number => String(a).localeCompare(String(b));

/** Même contenu, à l'ordre des clés près ; l'ordre des éléments masqués (`hidden`) ne compte pas non plus. */
const normalize = (value: unknown, key?: string): unknown => {
    if (Array.isArray(value)) {
        const items = value.map(item => normalize(item));
        return key === 'hidden' ? [...items].sort(compareText) : items;
    }
    if (typeof value !== 'object' || value === null) return value;
    return Object.entries(value)
        .sort(([a], [b]) => compareText(a, b))
        .map(([name, content]) => [name, normalize(content, name)]);
};

/** Deux personnalisations (historique ou détail) donnent-elles le même affichage ? */
export const isSameLayout = <L extends object>(a: L, b: L): boolean =>
    JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
