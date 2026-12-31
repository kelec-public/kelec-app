import { CarTypeForm, chargingLimitMode, chargingLimitUpdatedAt, formatChargingLimitUpdate } from "../../../src/packages/kelec-car-type/models/carTypeForm";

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

test('Nissan : free for every model, because the car does not report its limit', () => {
    const nissan = { ...form('micra_ev'), brand: { label: 'Nissan', value: 'nissan' } as any };
    expect(chargingLimitMode(nissan, null)).toBe('editable');
    expect(chargingLimitMode({ ...nissan, battery: null }, null)).toBe('hidden');
});

test('date de mise à jour de la limite : undefined si absente ou illisible', () => {
    expect(chargingLimitUpdatedAt('2025-04-18T06:51:09Z')).toEqual(new Date('2025-04-18T06:51:09Z'));
    expect(chargingLimitUpdatedAt(undefined)).toBeUndefined();
    expect(chargingLimitUpdatedAt('pas une date')).toBeUndefined();
});

describe('formatChargingLimitUpdate', () => {
    const fr: Record<string, string> = { lastUpdated: 'Dernière mise à jour : ', yesterdayAt: 'hier à ', the: ' le ', at: ' à ' };
    const t = (key: string) => fr[key];
    const now = new Date(2026, 10, 30, 20, 0);

    test("aujourd'hui : l'heure seule", () => {
        expect(formatChargingLimitUpdate(new Date(2026, 10, 30, 0, 12), now, t)).toBe('Dernière mise à jour : 00:12');
    });

    test('hier', () => {
        expect(formatChargingLimitUpdate(new Date(2026, 10, 29, 9, 5), now, t)).toBe('Dernière mise à jour : hier à 09:05');
    });

    test("cette année : jour et mois, sans l'année", () => {
        expect(formatChargingLimitUpdate(new Date(2026, 10, 24, 0, 12), now, t)).toBe('Dernière mise à jour : le 24/11 à 00:12');
    });

    test("une autre année : avec l'année", () => {
        expect(formatChargingLimitUpdate(new Date(2025, 3, 18, 8, 51), now, t)).toBe('Dernière mise à jour : le 18/04/2025 à 08:51');
    });

    test('clé vide dans une langue : pas de double espace', () => {
        const noArticle = (key: string) => (key === 'the' ? '' : fr[key]);
        expect(formatChargingLimitUpdate(new Date(2026, 10, 24, 0, 12), now, noArticle)).toBe('Dernière mise à jour : 24/11 à 00:12');
    });
});
