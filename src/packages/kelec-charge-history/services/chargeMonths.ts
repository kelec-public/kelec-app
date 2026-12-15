import Charge from "../models/Charge";
import { ChargeMonth, ChargeMonthDay, ChargeMonthWeek } from "../models/ChargeMonth";
import { Filter, isAfterMergeFilter } from "../models/Filter";
import { applyFilters } from "./chargesFilters";

/** Clé d'un mois (`ChargeMonth.monthYear`) : "<mois 0-11>-<année>". */
export const monthKey = (date: Date): string => date.getMonth() + "-" + date.getFullYear();
export const monthKeyOf = (monthNumber: number, year: number): string => monthKey(new Date(year, monthNumber, 1));

export const sortByStartDate = (charges: Charge[], sortDesc: boolean): Charge[] =>
    [...charges].sort((a, b) => sortDesc
        ? b.getStartDate().getTime() - a.getStartDate().getTime()
        : a.getStartDate().getTime() - b.getStartDate().getTime());

/** Écart maximal (en %) entre le niveau de fin d'une charge et le niveau de début de la suivante. */
const MERGE_BATTERY_TOLERANCE = 1;
/** Délai maximal entre la fin d'une charge et le début de la suivante. */
const MERGE_MAX_GAP_MS = 12 * 60 * 60 * 1000;

/** `next` prolonge `previous` : niveaux qui se suivent (à ±1 %), moins de 12 h d'écart, même type (V2G ou non). */
const continuesCharge = (previous: Charge, next: Charge): boolean =>
    previous.chargeEndBatteryLevel !== undefined &&
    next.chargeStartBatteryLevel !== undefined &&
    Math.abs(next.chargeStartBatteryLevel - previous.chargeEndBatteryLevel) <= MERGE_BATTERY_TOLERANCE &&
    next.getStartDate().getTime() - previous.getEndDate().getTime() < MERGE_MAX_GAP_MS &&
    previous.isV2G === next.isV2G;

/**
 * Fusionne les charges consécutives qui se prolongent (voir `continuesCharge`).
 * `charges` doit être trié par date croissante.
 */
export const mergeCharges = (charges: Charge[]): Charge[] => {
    const merged: Charge[] = [];
    let i = 0;
    while (i < charges.length) {
        let current = charges[i];
        let j = i + 1;
        let subCharges: Charge[] | undefined;
        while (j < charges.length && continuesCharge(current, charges[j])) {
            const next = charges[j];
            // Une seule copie par groupe, sans modifier les sous-charges d'origine.
            subCharges ??= current.getSubCharges().length ? [...current.getSubCharges()] : [current];
            subCharges.push(next);

            current = new Charge(
                current.chargeStartDate,
                next.chargeEndDate,
                current.getDurationInMinutes() + next.getDurationInMinutes(),
                current.chargeStartBatteryLevel,
                next.chargeEndBatteryLevel,
                current.getEnergyRecovered() + next.getEnergyRecovered(),
                next.chargeEndStatus,
                true,
                subCharges,
                current.mileageAtStart,
                current.inaccurateMileage && next.inaccurateMileage,
                current.getV2GEnergyDischarged() + next.getV2GEnergyDischarged(),
                current.isV2G || next.isV2G,
            );
            j++;
        }
        merged.push(current);
        i = j;
    }
    return merged;
};

type SelectOptions = {
    merge: boolean;
    sortDesc?: boolean;
    /** Seuil DC de la voiture (voir `Charge.dcThresholdKw`), pour le filtre « DC uniquement ». */
    dcThresholdKw?: number;
};

/**
 * Charges telles que l'écran les affiche : filtrées, fusionnées si demandé, puis triées.
 * La fusion se fait toujours sur une liste triée par date croissante, quel que soit l'ordre reçu.
 * Les filtres portent sur les charges d'origine, sauf « fusionnées uniquement », appliqué après la fusion.
 */
export const selectCharges = (
    charges: Charge[],
    filters: Filter[],
    { merge, sortDesc = true, dcThresholdKw }: SelectOptions,
): Charge[] => {
    let selected = applyFilters(filters.filter(filter => !isAfterMergeFilter(filter)), charges, dcThresholdKw);
    if (merge) selected = mergeCharges(sortByStartDate(selected, false));
    selected = applyFilters(filters.filter(isAfterMergeFilter), selected, dcThresholdKw);
    return sortByStartDate(selected, sortDesc);
};

/** Nombre de mois distincts contenant au moins une charge après filtrage (et fusion si demandée). */
export const countMonths = (charges: Charge[], filters: Filter[], merge: boolean, dcThresholdKw?: number): number =>
    getMonthKeys(selectCharges(charges, filters, { merge, dcThresholdKw })).length;

/** Clés des mois des charges, dans l'ordre des charges (déjà triées) : position de chaque mois dans la liste paginée. */
export const getMonthKeys = (charges: Charge[]): string[] =>
    [...new Set(charges.map(charge => monthKey(charge.getStartDate())))];

type BuildOptions = SelectOptions & {
    monthLimit?: number; // nombre de mois à construire (pagination)
};

/** Filtre, fusionne si demandé, trie puis regroupe les charges par mois. */
export const buildChargeMonths = (
    charges: Charge[],
    filters: Filter[],
    { merge, sortDesc = true, monthLimit = 2, dcThresholdKw }: BuildOptions,
): ChargeMonth[] => {
    return groupChargeMonths(selectCharges(charges, filters, { merge, sortDesc, dcThresholdKw }), monthLimit);
};

/** Regroupe une sélection déjà triée, partagée entre la liste, le bilan et l’export. */
export const groupChargeMonths = (selected: Charge[], monthLimit = Infinity): ChargeMonth[] => {

    // Les charges étant triées, les mois sortent déjà dans le bon ordre.
    const months: ChargeMonth[] = [];
    const minutesByMonth: number[] = [];
    for (const charge of selected) {
        const date = charge.getStartDate();
        const key = monthKey(date);

        let month = months[months.length - 1];
        if (month?.monthYear !== key) {
            if (months.length === monthLimit) break;
            month = {
                monthYear: key,
                monthNumber: date.getMonth(),
                year: date.getFullYear(),
                charges: [],
                totalTimeCharged: [0, 0],
                totalEnergyRecovered: 0,
            };
            months.push(month);
            minutesByMonth.push(0);
        }

        month.charges.push(charge);
        month.totalEnergyRecovered += charge.getEnergyRecovered();
        minutesByMonth[months.length - 1] += charge.getDurationInMinutes();
    }

    months.forEach((month, index) => {
        const minutes = minutesByMonth[index];
        month.totalEnergyRecovered = parseFloat(month.totalEnergyRecovered.toFixed(2));
        month.totalTimeCharged = [Math.floor(minutes / 60), Math.floor(minutes % 60)];
    });
    return months;
};

/** Un élément par jour du mois (calendrier, barres par jour). Une charge compte pour le jour où elle commence. `dcThresholdKw` : voir `Charge.dcThresholdKw`. */
export const getMonthDays = (
    month: ChargeMonth,
    now: Date = new Date(),
    dcThresholdKw: number = Charge.DC_THRESHOLD_KW,
): ChargeMonthDay[] => {
    const daysInMonth = new Date(month.year, month.monthNumber + 1, 0).getDate();

    const dcByDay = new Map<number, boolean>();
    for (const charge of month.charges) {
        const day = charge.getStartDate().getDate();
        dcByDay.set(day, dcByDay.get(day) || charge.isDCCharge(dcThresholdKw));
    }

    return Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        return {
            day,
            hasCharge: dcByDay.has(day),
            hasDCCharge: dcByDay.get(day) ?? false,
            isFuture: new Date(month.year, month.monthNumber, day).getTime() > now.getTime(),
            isToday: now.getFullYear() === month.year && now.getMonth() === month.monthNumber && now.getDate() === day,
        };
    });
};

/** Jours du mois rangés par semaine, du lundi au dimanche (cases vides avant le 1er et après le dernier jour). */
export const getCalendarWeeks = (month: ChargeMonth, days: ChargeMonthDay[]): ChargeMonthWeek[] => {
    // getDay : 0 = dimanche ; décalage du 1er par rapport au lundi
    const offset = (new Date(month.year, month.monthNumber, 1).getDay() + 6) % 7;
    const cells: (ChargeMonthDay | null)[] = [...Array(offset).fill(null), ...days];
    while (cells.length % 7 !== 0) cells.push(null);

    const weeks: ChargeMonthWeek[] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
};

/** Charges du mois qui commencent le jour donné (jour sélectionné dans le calendrier). */
export const getChargesOfDay = (month: ChargeMonth, day: number): Charge[] =>
    month.charges.filter(charge => charge.getStartDate().getDate() === day);
