import { MoveDirection } from "../../../lib/clients/accounts/account";

/** Copie de la liste où l'élément `index` a échangé sa place avec son voisin. Aux bords, la liste est rendue telle quelle. */
export function moveItem<T>(items: readonly T[], index: number, direction: MoveDirection): T[] {
    const target = direction === MoveDirection.UP ? index - 1 : index + 1;
    const result = [...items];
    if (index < 0 || index >= items.length || target < 0 || target >= items.length) return result;

    [result[index], result[target]] = [result[target], result[index]];
    return result;
}

/** Vrai si les deux listes ont les mêmes éléments dans le même ordre. */
export function sameOrder<T>(a: readonly T[], b: readonly T[]): boolean {
    return a.length === b.length && a.every((item, index) => item === b[index]);
}
