import Charge from "../../../src/packages/kelec-charge-history/models/Charge";
import ChargeProfileAssignments from "../../../src/packages/kelec-charge-history/models/ChargeProfileAssignments";

const charge = (start: string) => new Charge(start, start, 0, 20, 40, 10, 'ok');

describe('ChargeProfileAssignments', () => {
    test('a charge is found by its start, within 5 s; a new choice replaces the former one', () => {
        const assignments = new ChargeProfileAssignments().with(charge('2024-01-01T10:00:00Z'), 'outside');
        expect(assignments.get(charge('2024-01-01T10:00:03Z'))).toBe('outside');
        expect(assignments.get(charge('2024-01-01T11:00:00Z'))).toBeNull();

        const moved = assignments.with(charge('2024-01-01T10:00:01Z'), 'work');
        expect(moved.toJSON()).toEqual([{ chargeStartDate: '2024-01-01T10:00:01.000Z', profileId: 'work' }]);
        expect(moved.with(charge('2024-01-01T10:00:00Z'), 'home').toJSON()).toEqual([{ chargeStartDate: '2024-01-01T10:00:00.000Z', profileId: 'home' }]);
    });
});
