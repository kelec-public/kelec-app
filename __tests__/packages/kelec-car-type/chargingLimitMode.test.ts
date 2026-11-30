import { CarTypeForm, chargingLimitMode, chargingLimitUpdatedAt } from "../../../src/packages/kelec-car-type/models/carTypeForm";

const form = (model: string | null, battery = true): CarTypeForm => ({
    brand: { label: 'Renault', value: 'RENAULT' } as any,
    model: model === null ? null : { label: model, value: model } as any,
    battery: battery ? { label: '60 kWh', value: 0 } as any : null,
    chargingLimit: 80,
    leasing: undefined,
    supportsV2G: false,
});

test('limite lue dans la voiture : bloquée, quel que soit le modèle', () => {
    expect(chargingLimitMode(form('megane_e_tech'), 90)).toBe('locked');
    expect(chargingLimitMode(form('zoe_e_tech'), 90)).toBe('locked');
    expect(chargingLimitMode(form(null, false), 90)).toBe('locked');
});

test("pas de limite lue : libre si le modèle la gère, cachée sinon", () => {
    expect(chargingLimitMode(form('megane_e_tech'), null)).toBe('editable');
    expect(chargingLimitMode(form('zoe_e_tech'), null)).toBe('hidden');
    expect(chargingLimitMode(form('megane_e_tech', false), null)).toBe('hidden');
});

test('date de mise à jour de la limite : undefined si absente ou illisible', () => {
    expect(chargingLimitUpdatedAt('2025-04-18T06:51:09Z')).toEqual(new Date('2025-04-18T06:51:09Z'));
    expect(chargingLimitUpdatedAt(undefined)).toBeUndefined();
    expect(chargingLimitUpdatedAt('pas une date')).toBeUndefined();
});
