import { formatChargePeriod } from "../../../src/packages/kelec-charge-history/services/chargePeriod";

// format de l'appareil (fr-FR en local, en-US en CI) : on compare aux mêmes appels de Intl
const time = (date: Date) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const day = (date: Date) => date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: '2-digit' });

describe('formatChargePeriod', () => {
    test('même jour : les heures puis la date une seule fois', () => {
        const start = new Date('2025-07-04T08:00:00');
        const end = new Date('2025-07-04T11:22:00');
        expect(formatChargePeriod(start, end)).toBe(`${time(start)} - ${time(end)} (${day(start)})`);
    });

    test('sur deux jours : chaque heure avec sa date', () => {
        const start = new Date('2025-07-04T15:41:00');
        const end = new Date('2025-07-05T19:03:00');
        expect(formatChargePeriod(start, end)).toBe(`${time(start)} (${day(start)}) - ${time(end)} (${day(end)})`);
        expect(day(start)).not.toBe(day(end));
    });
});
