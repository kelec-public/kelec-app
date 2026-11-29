import { MoveDirection } from "../../../src/lib/clients/accounts/account";
import { moveItem, sameOrder } from "../../../src/packages/kelec-profile/services/carOrder";

describe('moveItem', () => {
    test('échange avec le voisin du dessus ou du dessous', () => {
        expect(moveItem(['a', 'b', 'c'], 1, MoveDirection.UP)).toEqual(['b', 'a', 'c']);
        expect(moveItem(['a', 'b', 'c'], 1, MoveDirection.DOWN)).toEqual(['a', 'c', 'b']);
    });

    test('ne change rien aux bords et ne modifie pas la liste d\'origine', () => {
        const items = ['a', 'b'];
        expect(moveItem(items, 0, MoveDirection.UP)).toEqual(['a', 'b']);
        expect(moveItem(items, 1, MoveDirection.DOWN)).toEqual(['a', 'b']);
        moveItem(items, 0, MoveDirection.DOWN);
        expect(items).toEqual(['a', 'b']);
    });
});

test('sameOrder compare l\'ordre des éléments', () => {
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameOrder(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameOrder(['a'], ['a', 'b'])).toBe(false);
});
