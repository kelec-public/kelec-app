import { isValidTimeOfDay, MAX_CHARGING_LOSS, minutesOfDay, OffPeakSlot, PeakOffPeakTariff, Tariff, TariffKind, toLocalDate, withDays } from "./Tariff";

/** Tarif en cours de saisie : les prix restent du texte tant qu'ils ne sont pas validés. */
export type TariffDraft = {
    id: string;
    validFrom: string | null;
    kind: TariffKind;
    pricePerKwh: string;
    peakPrice: string;
    offPeakPrice: string;
    offPeakSlots: OffPeakSlot[];
    superOffPeakEnabled: boolean;
    superOffPeakPrice: string;
    superOffPeakSlots: OffPeakSlot[];
};

/** Résultat d'une validation : la valeur, ou la clé de traduction de l'erreur. */
export type Validated<T> = { ok: true; value: T } | { ok: false; errorKey: string };

export const DEFAULT_OFF_PEAK_SLOT: OffPeakSlot = { start: '22:00', end: '06:00' };
export const DEFAULT_SUPER_OFF_PEAK_SLOT: OffPeakSlot = { start: '02:00', end: '06:00' };

/** Nouveau tarif : « depuis le début » si c'est le premier, sinon à partir d'aujourd'hui. */
export function newDraft(id: string, tariffs: Tariff[], today: Date): TariffDraft {
    return {
        id,
        validFrom: tariffs.length === 0 ? null : toLocalDate(today),
        kind: 'flat',
        pricePerKwh: '',
        peakPrice: '',
        offPeakPrice: '',
        offPeakSlots: [DEFAULT_OFF_PEAK_SLOT],
        superOffPeakEnabled: false,
        superOffPeakPrice: '',
        superOffPeakSlots: [DEFAULT_SUPER_OFF_PEAK_SLOT],
    };
}

export function draftFromTariff(tariff: Tariff): TariffDraft {
    const draft = newDraft(tariff.id, [], new Date());
    draft.validFrom = tariff.validFrom;
    draft.kind = tariff.kind;
    if (tariff.kind === 'flat') {
        draft.pricePerKwh = String(tariff.pricePerKwh);
    } else {
        draft.peakPrice = String(tariff.peakPrice);
        draft.offPeakPrice = String(tariff.offPeakPrice);
        draft.offPeakSlots = tariff.offPeakSlots;
        if (tariff.superOffPeak) {
            draft.superOffPeakEnabled = true;
            draft.superOffPeakPrice = String(tariff.superOffPeak.price);
            draft.superOffPeakSlots = tariff.superOffPeak.slots;
        }
    }
    return draft;
}

/** Prix saisi (virgule ou point) → nombre positif, ou `null`. */
export function parsePrice(text: string): number | null {
    const normalized = text.trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
    return Number(normalized);
}

/** Pertes saisies (%, virgule ou point) : vide = 0, sinon de 0 à 100. `null` si la saisie n'est pas valide. */
export function parseChargingLoss(text: string): number | null {
    if (text.trim() === '') return 0;
    const loss = parsePrice(text);
    return loss !== null && loss <= MAX_CHARGING_LOSS ? loss : null;
}

export function tariffFromDraft(draft: TariffDraft): Validated<Tariff> {
    const base = { id: draft.id, validFrom: draft.validFrom };

    if (draft.kind === 'flat') {
        const pricePerKwh = parsePrice(draft.pricePerKwh);
        if (pricePerKwh === null) return { ok: false, errorKey: 'invalidPrice' };
        return { ok: true, value: { ...base, kind: 'flat', pricePerKwh } };
    }

    const peakPrice = parsePrice(draft.peakPrice);
    const offPeakPrice = parsePrice(draft.offPeakPrice);
    if (peakPrice === null || offPeakPrice === null) return { ok: false, errorKey: 'invalidPrice' };
    const offPeak = validateSlots(draft.offPeakSlots, 'addAtLeastOneOffPeakSlot');
    if (!offPeak.ok) return offPeak;
    const tariff: PeakOffPeakTariff = { ...base, kind: 'peakOffPeak', peakPrice, offPeakPrice, offPeakSlots: offPeak.value };
    if (draft.superOffPeakEnabled) {
        const price = parsePrice(draft.superOffPeakPrice);
        if (price === null) return { ok: false, errorKey: 'invalidPrice' };
        const slots = validateSlots(draft.superOffPeakSlots, 'addAtLeastOneSuperOffPeakSlot');
        if (!slots.ok) return slots;
        tariff.superOffPeak = { price, slots: slots.value };
    }
    return { ok: true, value: tariff };
}

function validateSlots(slots: OffPeakSlot[], emptyError: string): Validated<OffPeakSlot[]> {
    if (slots.length === 0) return { ok: false, errorKey: emptyError };
    const isSlotValid = (slot: OffPeakSlot) =>
        isValidTimeOfDay(slot.start) && isValidTimeOfDay(slot.end) && slot.start !== slot.end
        && (slot.days === undefined || slot.days.length > 0);
    if (!slots.every(isSlotValid)) return { ok: false, errorKey: 'invalidOffPeakSlot' };

    // jours dans l'ordre de la semaine, et pas de champ `days` pour « tous les jours »
    const normalized = slots.map(slot => slot.days ? withDays(slot, slot.days) : slot);
    return { ok: true, value: normalized };
}

const DAY_MINUTES = 24 * 60;

/** Plage en minutes dans la journée ; une plage qui passe minuit est coupée en deux (soir, puis matin). */
export function slotMinutes(slot: OffPeakSlot): [number, number][] {
    const start = minutesOfDay(slot.start);
    const end = minutesOfDay(slot.end);
    return end > start ? [[start, end]] : [[start, DAY_MINUTES], [0, end]];
}
