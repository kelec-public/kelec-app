import AsyncStorage from "@react-native-async-storage/async-storage";
import { FlatTariff, OffPeakSlot, Tariff } from "../../../src/packages/kelec-charge-cost/models/Tariff";
import { draftFromTariff, newDraft, parseChargingLoss, parsePrice, tariffFromDraft } from "../../../src/packages/kelec-charge-cost/models/tariffDraft";
import { canDeleteTariff, deleteTariff, tariffEnd, tariffStatus, upsertTariff, withPeriod } from "../../../src/packages/kelec-charge-cost/services/tariffList";
import { defaultProfiles, findProfile, hasAnyTariff, nameToStore, profileName, profileTariffs } from "../../../src/packages/kelec-charge-cost/models/ChargeProfile";
import { TariffRepository } from "../../../src/packages/kelec-charge-cost/services/tariffRepository";
import { currencySymbol, formatKwhPrice, formatPrice, formatPricePerKwh } from "../../../src/packages/kelec-charge-cost/services/priceFormat";
import { dayCoverages, daySchedules, formatDays, formatDuration, isSameEveryDay, offPeakMinutesPerDay, offPeakMinutesPerWeek, offPeakRanges, offPeakSaving, peakSlots } from "../../../src/packages/kelec-charge-cost/services/offPeakSummary";

const flat = (id: string, validFrom: string | null, pricePerKwh = 0.2): FlatTariff =>
    ({ id, validFrom, kind: 'flat', pricePerKwh });

describe("tariff draft", () => {
    test("the first tariff starts from the beginning, the next ones today", () => {
        const today = new Date(2026, 9, 17);
        expect(newDraft('a', [], today).validFrom).toBeNull();
        expect(newDraft('b', [flat('a', null)], today).validFrom).toBe('2026-10-17');
    });

    test("prices accept a comma or a dot", () => {
        expect(parsePrice("0,2516")).toBe(0.2516);
        expect(parsePrice(" 0.27 ")).toBe(0.27);
        expect(parsePrice("")).toBeNull();
        expect(parsePrice("-1")).toBeNull();
        expect(parsePrice("abc")).toBeNull();
    });

    test("charging losses: empty is none, from 0 to 100 %", () => {
        expect(parseChargingLoss("")).toBe(0);
        expect(parseChargingLoss(" 10 ")).toBe(10);
        expect(parseChargingLoss("12,5")).toBe(12.5);
        expect(parseChargingLoss("100")).toBe(100);
        expect(parseChargingLoss("100,1")).toBeNull();
        expect(parseChargingLoss("-5")).toBeNull();
        expect(parseChargingLoss("10,")).toBeNull();
    });

    test("flat rate", () => {
        const draft = { ...newDraft('a', [], new Date()), pricePerKwh: "0,25" };
        expect(tariffFromDraft(draft)).toEqual({ ok: true, value: { id: 'a', validFrom: null, kind: 'flat', pricePerKwh: 0.25 } });
        expect(tariffFromDraft({ ...draft, pricePerKwh: "" })).toEqual({ ok: false, errorKey: 'invalidPrice' });
    });

    test("peak / off-peak: prices and at least one valid slot", () => {
        const draft = { ...newDraft('a', [], new Date()), kind: 'peakOffPeak' as const, peakPrice: "0.27", offPeakPrice: "0.21" };
        expect(tariffFromDraft(draft)).toMatchObject({ ok: true, value: { peakPrice: 0.27, offPeakPrice: 0.21, offPeakSlots: [{ start: '22:00', end: '06:00' }] } });
        expect(tariffFromDraft({ ...draft, offPeakPrice: "" })).toEqual({ ok: false, errorKey: 'invalidPrice' });
        expect(tariffFromDraft({ ...draft, offPeakSlots: [] })).toEqual({ ok: false, errorKey: 'addAtLeastOneOffPeakSlot' });
        expect(tariffFromDraft({ ...draft, offPeakSlots: [{ start: '22:00', end: '22:00' }] })).toEqual({ ok: false, errorKey: 'invalidOffPeakSlot' });
    });

    test("overlapping off-peak slots are accepted (the time is counted once)", () => {
        const draft = { ...newDraft('a', [], new Date()), kind: 'peakOffPeak' as const, peakPrice: "0.27", offPeakPrice: "0.21" };
        const withSlots = (...offPeakSlots: OffPeakSlot[]) => tariffFromDraft({ ...draft, offPeakSlots });
        expect(withSlots({ start: '22:00', end: '06:00' }, { start: '03:00', end: '07:00' }).ok).toBe(true);
        // le vendredi soir déborde sur le samedi matin
        expect(withSlots({ start: '22:00', end: '06:00', days: [1, 2, 3, 4, 5] }, { start: '00:00', end: '01:00', days: [6, 0] }).ok).toBe(true);
        // aucun jour : refusé
        expect(withSlots({ start: '22:00', end: '06:00', days: [] })).toEqual({ ok: false, errorKey: 'invalidOffPeakSlot' });
    });

    test("days are stored in the order of the week, and not at all for every day", () => {
        const draft = { ...newDraft('a', [], new Date()), kind: 'peakOffPeak' as const, peakPrice: "0.27", offPeakPrice: "0.21" };
        const saved = tariffFromDraft({ ...draft, offPeakSlots: [
            { start: '22:00', end: '06:00', days: [0, 3, 1] },
            { start: '12:00', end: '14:00', days: [0, 1, 2, 3, 4, 5, 6] },
        ] });
        expect(saved.ok && saved.value.kind === 'peakOffPeak' && saved.value.offPeakSlots).toEqual([
            { start: '22:00', end: '06:00', days: [1, 3, 0] },
            { start: '12:00', end: '14:00' },
        ]);
        expect(saved.ok && saved.value.kind === 'peakOffPeak' && 'days' in saved.value.offPeakSlots[1]).toBe(false);
    });

    test("editing a tariff starts from its values", () => {
        const tariff: Tariff = { id: 'a', validFrom: '2027-02-01', kind: 'peakOffPeak', peakPrice: 0.27, offPeakPrice: 0.21, offPeakSlots: [{ start: '12:30', end: '14:30' }] };
        expect(tariffFromDraft(draftFromTariff(tariff))).toEqual({ ok: true, value: tariff });
    });
});

describe("tariff list", () => {
    const tariffs = [flat('first', null), flat('second', '2027-02-01')];

    test("adds a tariff, sorted by start date", () => {
        const result = upsertTariff(tariffs, flat('third', '2026-06-01'));
        expect(result.ok && result.value.map(t => t.id)).toEqual(['first', 'third', 'second']);
    });

    test("edits a tariff by its id, even when its date changes", () => {
        const result = upsertTariff(tariffs, flat('second', '2028-01-01', 0.3));
        expect(result.ok && result.value).toEqual([flat('first', null), flat('second', '2028-01-01', 0.3)]);
    });

    test("two tariffs cannot start on the same day", () => {
        expect(upsertTariff(tariffs, flat('third', '2027-02-01'))).toEqual({ ok: false, errorKey: 'tariffSameStartDate' });
    });

    test("only the first tariff has no start date", () => {
        expect(upsertTariff(tariffs, flat('first', '2026-01-01'))).toEqual({ ok: false, errorKey: 'tariffStartDateRequired' });
        expect(upsertTariff(tariffs, flat('third', null))).toEqual({ ok: false, errorKey: 'tariffStartDateRequired' });
        expect(upsertTariff([], flat('first', null)).ok).toBe(true);
    });

    test("the first tariff can only be deleted when it is alone", () => {
        expect(canDeleteTariff(tariffs, 'first')).toBe(false);
        expect(deleteTariff(tariffs, 'first')).toEqual({ ok: false, errorKey: 'cannotDeleteFirstTariff' });
        expect(deleteTariff(tariffs, 'second')).toEqual({ ok: true, value: [flat('first', null)] });
        expect(canDeleteTariff([flat('first', null)], 'first')).toBe(true);
    });

    test("a tariff ends the day before the next one starts", () => {
        expect(tariffEnd(tariffs, 'first')).toBe('2027-01-31');
        expect(tariffEnd(tariffs, 'second')).toBeNull();
        expect(tariffEnd([flat('first', null), flat('second', '2028-03-01')], 'first')).toBe('2028-02-29');
    });

    test("the period of a tariff being entered is placed among the others", () => {
        expect(tariffEnd(tariffs, 'unknown')).toBeNull();
        // nouveau tarif au milieu : il s'arrête la veille du suivant, et le précédent la veille de lui
        const entered = withPeriod(tariffs, { id: 'new', validFrom: '2026-06-01' });
        expect(tariffEnd(entered, 'new')).toBe('2027-01-31');
        expect(tariffEnd(entered, 'first')).toBe('2026-05-31');
        // tarif modifié : sa nouvelle date remplace l'ancienne
        expect(tariffEnd(withPeriod(tariffs, { id: 'second', validFrom: null }), 'second')).toBeNull();
    });
});

describe("TariffRepository", () => {
    beforeEach(async () => {
        await AsyncStorage.clear();
    });

    const stored = async (key: string) => JSON.parse(await AsyncStorage.getItem(key) ?? 'null');

    test("nothing stored: no tariff, in euros", async () => {
        expect(await TariffRepository.get('vin1')).toEqual({ currency: 'EUR', profiles: defaultProfiles([]) });
    });

    test("listeners get each saved version, with its car, until they unsubscribe", async () => {
        const listener = jest.fn();
        const unsubscribe = TariffRepository.subscribe(listener);
        await TariffRepository.save('vin1', { currency: 'EUR', profiles: defaultProfiles([flat('second', '2027-02-01'), flat('first', null)]) });
        expect(listener).toHaveBeenCalledWith({
            vin: 'vin1',
            settings: { currency: 'EUR', profiles: defaultProfiles([flat('first', null), flat('second', '2027-02-01')]) },
        });
        unsubscribe();
        await TariffRepository.save('vin1', { currency: 'EUR', profiles: defaultProfiles([]) });
        expect(listener).toHaveBeenCalledTimes(1);
    });

    test("tariffs are saved per car, sorted; the currency is shared by all cars", async () => {
        await AsyncStorage.setItem('electricityTariffsPerVehicle', 'true');
        await TariffRepository.save('vin1', { currency: 'NOK', profiles: defaultProfiles([flat('second', '2027-02-01'), flat('first', null)]) });
        expect(await stored('vin1/electricityTariffs')).toEqual([flat('first', null), flat('second', '2027-02-01')]);
        expect(await stored('electricityTariffs')).toEqual({ currency: 'NOK' });

        expect(await TariffRepository.get('vin1')).toEqual({ currency: 'NOK', profiles: defaultProfiles([flat('first', null), flat('second', '2027-02-01')]) });
        // une autre voiture : pas de tarif, mais la même devise
        expect(await TariffRepository.get('vin2')).toEqual({ currency: 'NOK', profiles: defaultProfiles([]) });

        await TariffRepository.save('vin2', { currency: 'SEK', profiles: defaultProfiles([flat('other', null, 0.3)]) });
        expect(await TariffRepository.get('vin1')).toEqual({ currency: 'SEK', profiles: defaultProfiles([flat('first', null), flat('second', '2027-02-01')]) });
    });

    test("charging losses are saved per car, and removed when set back to 0", async () => {
        await AsyncStorage.setItem('electricityTariffsPerVehicle', 'true');
        await TariffRepository.save('vin1', { currency: 'EUR', profiles: defaultProfiles([flat('first', null)]), chargingLoss: 12.5 });
        expect(await AsyncStorage.getItem('vin1/chargingLoss')).toBe('12.5');
        expect(await TariffRepository.get('vin1')).toEqual({ currency: 'EUR', profiles: defaultProfiles([flat('first', null)]), chargingLoss: 12.5 });
        // une autre voiture : pas de pertes
        expect(await TariffRepository.get('vin2')).toEqual({ currency: 'EUR', profiles: defaultProfiles([]) });
        // les autres enregistrements gardent les pertes qu'on leur donne
        await TariffRepository.save('vin1', { ...await TariffRepository.get('vin1'), currency: 'GBP' });
        expect(await TariffRepository.get('vin1')).toMatchObject({ currency: 'GBP', chargingLoss: 12.5 });

        await TariffRepository.save('vin1', { currency: 'EUR', profiles: defaultProfiles([flat('first', null)]), chargingLoss: 0 });
        expect(await AsyncStorage.getItem('vin1/chargingLoss')).toBeNull();
        expect(await TariffRepository.get('vin1')).toEqual({ currency: 'EUR', profiles: defaultProfiles([flat('first', null)]) });
    });

    test("the former shared tariff is copied once to the cars already there", async () => {
        const legacy = { currency: 'CHF', tariffs: [flat('second', '2027-02-01'), flat('first', null)] };
        await AsyncStorage.setItem('electricityTariffs', JSON.stringify(legacy));
        await AsyncStorage.setItem('vin2/electricityTariffs', JSON.stringify([flat('own', null, 0.3)]));

        // avant la migration : l'ancien tarif commun s'applique
        expect(await TariffRepository.get('vin1')).toEqual({ currency: 'CHF', profiles: defaultProfiles([flat('first', null), flat('second', '2027-02-01')]) });

        await TariffRepository.migrateToVehicles(['vin1', 'vin2']);
        expect(await stored('vin1/electricityTariffs')).toEqual([flat('first', null), flat('second', '2027-02-01')]);
        // une voiture qui a déjà ses tarifs les garde
        expect(await stored('vin2/electricityTariffs')).toEqual([flat('own', null, 0.3)]);
        // l'ancienne clé n'est pas effacée
        expect(await stored('electricityTariffs')).toEqual(legacy);

        // une voiture ajoutée ensuite démarre sans tarif, même si on relance la migration
        await TariffRepository.migrateToVehicles(['vin1', 'vin2', 'vin3']);
        expect(await TariffRepository.get('vin3')).toEqual({ currency: 'CHF', profiles: defaultProfiles([]) });
        expect(await AsyncStorage.getItem('vin3/electricityTariffs')).toBeNull();
    });

    test("each profile keeps its own tariffs; the home tariffs stay without profile id", async () => {
        await AsyncStorage.setItem('electricityTariffsPerVehicle', 'true');
        await AsyncStorage.setItem('vin1/electricityTariffs', JSON.stringify([flat('home1', null)]));
        // tarifs enregistrés avant les profils : ceux du domicile
        const before = await TariffRepository.get('vin1');
        expect(before.profiles).toEqual(defaultProfiles([flat('home1', null)]));

        const work = { id: 'work', name: 'Travail', icon: 'work', tariffs: [flat('work2', '2027-01-01'), flat('work1', null, 0.1)] };
        await TariffRepository.save('vin1', { ...before, profiles: [...before.profiles, work] });
        expect(await stored('vin1/electricityTariffs')).toEqual([
            flat('home1', null),
            { ...flat('work1', null, 0.1), profileId: 'work' },
            { ...flat('work2', '2027-01-01'), profileId: 'work' },
        ]);
        expect(await stored('vin1/chargeProfiles')).toEqual([
            { id: 'home', icon: 'house' },
            { id: 'outside', icon: 'ev-station', variablePrice: true },
            { id: 'work', name: 'Travail', icon: 'work' },
        ]);
        expect((await TariffRepository.get('vin1')).profiles[2]).toEqual({ ...work, tariffs: [flat('work1', null, 0.1), flat('work2', '2027-01-01')] });

        // profil supprimé : ses tarifs aussi
        const after = await TariffRepository.get('vin1');
        await TariffRepository.save('vin1', { ...after, profiles: after.profiles.filter(profile => profile.id !== 'work') });
        expect(await stored('vin1/electricityTariffs')).toEqual([flat('home1', null)]);
    });

    test("nothing to copy: the migration is still marked done", async () => {
        await TariffRepository.migrateToVehicles(['vin1']);
        expect(await AsyncStorage.getItem('electricityTariffsPerVehicle')).toBe('true');
        expect(await AsyncStorage.getItem('vin1/electricityTariffs')).toBeNull();
    });
});

describe("charge profiles", () => {
    const profiles = defaultProfiles([flat('home1', null)]);
    const t = (key: string) => ({ chargeProfileHome: 'Domicile', chargeProfileOutside: 'Extérieur' } as Record<string, string>)[key] ?? key;

    test("an unknown or missing profile is the default one", () => {
        expect(findProfile(profiles, 'outside')?.id).toBe('outside');
        expect(findProfile(profiles, null)?.id).toBe('home');
        expect(findProfile(profiles, 'deleted')?.id).toBe('home');
        expect(findProfile([], null)).toBeUndefined();
    });

    test("a variable-price profile has no tariff", () => {
        expect(profileTariffs(profiles[0])).toEqual([flat('home1', null)]);
        expect(profileTariffs({ ...profiles[0], variablePrice: true })).toEqual([]);
        expect(hasAnyTariff(profiles)).toBe(true);
        expect(hasAnyTariff(defaultProfiles([]))).toBe(false);
    });

    test("the starting profiles keep their translated name until renamed", () => {
        expect(profileName(profiles[0], t)).toBe('Domicile');
        expect(profileName({ id: 'home', name: 'Maison' }, t)).toBe('Maison');
        expect(nameToStore('home', ' Domicile ', t)).toBeUndefined();
        expect(nameToStore('home', 'Maison', t)).toBe('Maison');
        expect(nameToStore('work', ' Travail ', t)).toBe('Travail');
    });
});

describe("price format", () => {
    test("formats each currency", () => {
        // format de la machine (« 3,42 € » en fr, « €3.42 » en en-US) : on ne vérifie pas la place du symbole
        expect(formatPrice(3.42, 'EUR')).toMatch(/3[,.]42/);
        expect(formatPrice(3.42, 'EUR')).toContain('€');
        expect(formatPrice(3.42, 'GBP')).toMatch(/3[,.]42/);
        expect(formatPrice(3.42, 'GBP')).toContain('£');
        expect(formatPricePerKwh(0.2516, 'EUR')).toMatch(/0[,.]2516/);
        expect(formatPricePerKwh(0.2516, 'EUR')).toMatch(/€.*\/kWh$/);
        // devise sans centimes : on garde quand même les décimales d'un prix au kWh
        expect(formatPricePerKwh(25.5, 'ISK')).toMatch(/25[,.]50/);
        expect(formatPrice(3.42, 'CHF')).toMatch(/3[,.]42/);
    });

    test("price per kWh without the currency", () => {
        expect(formatKwhPrice(0.14)).toMatch(/^0[,.]14$/);
        expect(formatKwhPrice(0.2516)).toMatch(/^0[,.]2516$/);
    });

    test("currency symbol", () => {
        expect(currencySymbol('EUR')).toBe('€');
        expect(currencySymbol('GBP')).toBe('£');
    });
});

describe("off-peak summary", () => {
    test("a slot over midnight is split for the timeline", () => {
        expect(offPeakRanges([{ start: '22:00', end: '06:00' }, { start: '12:30', end: '14:00' }]))
            .toEqual([[1320, 1440], [0, 360], [750, 840]]);
    });

    test("total per day, overlapping time counted once", () => {
        expect(offPeakMinutesPerDay([{ start: '22:00', end: '06:00' }])).toBe(8 * 60);
        expect(offPeakMinutesPerDay([{ start: '22:00', end: '06:00' }, { start: '03:00', end: '07:00' }])).toBe(9 * 60);
        expect(offPeakMinutesPerDay([])).toBe(0);
    });

    test("days with the same slots are grouped, from Monday", () => {
        const nights: OffPeakSlot = { start: '22:00', end: '06:00', days: [1, 2, 3, 4, 5] };
        const noon: OffPeakSlot = { start: '12:00', end: '14:00', days: [3, 6] };
        expect(daySchedules([nights, noon])).toEqual([
            { days: [1, 2, 4, 5], slots: [nights] },
            { days: [3], slots: [nights, noon] },
            { days: [6], slots: [noon] },
            { days: [0], slots: [] },
        ]);
        expect(isSameEveryDay([nights, noon])).toBe(false);
        expect(isSameEveryDay([{ start: '22:00', end: '06:00' }])).toBe(true);
        expect(isSameEveryDay([])).toBe(true);
    });

    test("timelines show calendar days: the morning of a slot over midnight is on the next day", () => {
        const nights: OffPeakSlot = { start: '22:00', end: '06:00', days: [1, 2, 3, 4, 5] };
        const weekend: OffPeakSlot = { start: '00:00', end: '01:00', days: [6, 0] };
        expect(dayCoverages([nights, weekend])).toEqual([
            { days: [1], ranges: [[1320, 1440]] },
            { days: [2, 3, 4, 5], ranges: [[0, 360], [1320, 1440]] },
            // le samedi matin vient de la plage du vendredi ; 00:00 → 01:00 est fusionné dedans
            { days: [6], ranges: [[0, 360]] },
            { days: [0], ranges: [[0, 60]] },
        ]);
        expect(dayCoverages([{ start: '22:00', end: '06:00' }])).toEqual([
            { days: [1, 2, 3, 4, 5, 6, 0], ranges: [[0, 360], [1320, 1440]] },
        ]);
    });

    test("total per week", () => {
        expect(offPeakMinutesPerWeek([{ start: '22:00', end: '06:00' }])).toBe(7 * 8 * 60);
        expect(offPeakMinutesPerWeek([
            { start: '22:00', end: '06:00', days: [1, 2, 3, 4, 5] },
            { start: '00:00', end: '12:00', days: [6, 0] },
            { start: '12:00', end: '00:00', days: [6, 0] },
        // lundi : 22h → 24h ; mardi – vendredi : 8 h ; samedi et dimanche : 24 h (le samedi matin de la plage du vendredi compte une fois)
        ])).toBe(2 * 60 + 4 * 8 * 60 + 2 * 24 * 60);
    });

    test("days as text: three days in a row or more become a range", () => {
        const name = (day: number) => ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][day];
        expect(formatDays([1, 2, 3, 4, 5], name)).toBe('Mo – Fr');
        expect(formatDays([6, 0], name)).toBe('Sa, Su');
        expect(formatDays([0, 1, 3, 4, 5, 6], name)).toBe('Mo, We – Su');
        expect(formatDays([3], name)).toBe('We');
    });

    test("duration", () => {
        expect(formatDuration(480)).toBe('8 h');
        expect(formatDuration(450)).toBe('7 h 30');
        expect(formatDuration(65)).toBe('1 h 05');
    });

    test("saving only when off-peak is cheaper", () => {
        expect(offPeakSaving(0.2516, 0.1798)).toBe(29);
        expect(offPeakSaving(0.2, 0.2)).toBeNull();
        expect(offPeakSaving(0.2, null)).toBeNull();
        expect(offPeakSaving(0, 0)).toBeNull();
    });
});

describe("tariff status", () => {
    const tariffs = [flat('first', null), flat('second', '2027-02-01'), flat('third', '2027-06-01')];

    test("past, current and upcoming", () => {
        expect(tariffStatus(tariffs, 'first', '2027-03-15')).toBe('past');
        expect(tariffStatus(tariffs, 'second', '2027-03-15')).toBe('current');
        expect(tariffStatus(tariffs, 'third', '2027-03-15')).toBe('upcoming');
    });

    test("a tariff is current on its first and last day", () => {
        expect(tariffStatus(tariffs, 'second', '2027-02-01')).toBe('current');
        expect(tariffStatus(tariffs, 'second', '2027-05-31')).toBe('current');
        expect(tariffStatus(tariffs, 'first', '2027-01-31')).toBe('current');
    });
});

describe("peak hours", () => {
    test("the rest of the day", () => {
        expect(peakSlots([{ start: '22:00', end: '06:00' }])).toEqual([{ start: '06:00', end: '22:00' }]);
        expect(peakSlots([{ start: '22:00', end: '06:00' }, { start: '12:30', end: '14:00' }]))
            .toEqual([{ start: '06:00', end: '12:30' }, { start: '14:00', end: '22:00' }]);
    });

    test("a peak period over midnight is not split", () => {
        expect(peakSlots([{ start: '01:00', end: '05:00' }])).toEqual([{ start: '05:00', end: '01:00' }]);
        expect(peakSlots([{ start: '00:00', end: '06:00' }])).toEqual([{ start: '06:00', end: '00:00' }]);
    });

    test("none when off-peak covers the whole day", () => {
        expect(peakSlots([{ start: '00:00', end: '12:00' }, { start: '12:00', end: '00:00' }])).toEqual([]);
    });
});

describe("super off-peak settings", () => {
    const draft = {
        ...newDraft('a', [], new Date()), kind: 'peakOffPeak' as const, peakPrice: '0.27', offPeakPrice: '0.21',
        superOffPeakEnabled: true, superOffPeakPrice: '0,12',
    };

    test("the third price and at least one valid slot are required only when enabled", () => {
        expect(tariffFromDraft({ ...draft, superOffPeakPrice: '' })).toEqual({ ok: false, errorKey: 'invalidPrice' });
        expect(tariffFromDraft({ ...draft, superOffPeakSlots: [] })).toEqual({ ok: false, errorKey: 'addAtLeastOneSuperOffPeakSlot' });
        expect(tariffFromDraft({ ...draft, superOffPeakSlots: [{ start: '02:00', end: '02:00' }] }))
            .toEqual({ ok: false, errorKey: 'invalidOffPeakSlot' });
        expect(tariffFromDraft({ ...draft, superOffPeakEnabled: false, superOffPeakSlots: [], superOffPeakPrice: '' }))
            .toEqual({ ok: true, value: {
                id: 'a', validFrom: null, kind: 'peakOffPeak', peakPrice: 0.27, offPeakPrice: 0.21,
                offPeakSlots: [{ start: '22:00', end: '06:00' }],
            } });
    });

    test("super off-peak slots keep their own weekdays when edited", () => {
        const result = tariffFromDraft({ ...draft, superOffPeakSlots: [
            { start: '23:00', end: '03:00', days: [0, 5] },
            { start: '13:00', end: '14:00', days: [1, 2, 3, 4, 5, 6, 0] },
        ] });
        expect(result).toMatchObject({ ok: true, value: { superOffPeak: { price: 0.12, slots: [
            { start: '23:00', end: '03:00', days: [5, 0] }, { start: '13:00', end: '14:00' },
        ] } } });
        if (result.ok) expect(tariffFromDraft(draftFromTariff(result.value))).toEqual(result);
    });

    test("timelines exclude super off-peak minutes on both sides of midnight", () => {
        const priority: OffPeakSlot[] = [{ start: '23:00', end: '02:00', days: [0] }];
        expect(dayCoverages(draft.offPeakSlots, priority)).toEqual([
            { days: [1], ranges: [[120, 360], [1320, 1440]] },
            { days: [2, 3, 4, 5, 6], ranges: [[0, 360], [1320, 1440]] },
            { days: [0], ranges: [[0, 360], [1320, 1380]] },
        ]);
        expect(dayCoverages('allDay', [...draft.offPeakSlots, ...priority])).toEqual([
            { days: [1, 2, 3, 4, 5, 6, 0], ranges: [[360, 1320]] },
        ]);
    });
});
