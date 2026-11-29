import { MoveDirection } from "../../../lib/clients/accounts/account";

/** Copie de la liste où l'élément `index` a échangé sa place avec son voisin. Aux bords, une copie identique. */
export function moveItem<T>(items: readonly T[], index: number, direction: MoveDirection): T[] {
    const target = direction === MoveDirection.UP ? index - 1 : index + 1;
    const inBounds = (position: number) => position >= 0 && position < items.length;
    if (!inBounds(index) || !inBounds(target)) return [...items];

    return items.map((item, position) => {
        if (position === index) return items[target];
        if (position === target) return items[index];
        return item;
    });
}

/** Vrai si les deux listes ont les mêmes éléments dans le même ordre. */
export function sameOrder<T>(a: readonly T[], b: readonly T[]): boolean {
    return a.length === b.length && a.every((item, index) => item === b[index]);
}
