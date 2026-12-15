import { MileageLog } from "../../../lib/storage/sharedPlatformsData";
import Charge from "../models/Charge";

/**
 * Les relevés sont normalement chronologiques. On convertit leurs dates une
 * seule fois par synchronisation et on cherche le premier relevé >= début.
 * Pour des données désordonnées ou invalides, garder l'ordre de recherche initial.
 */
export function createMileageLookup(history: MileageLog[]) {
    const times = history.map(log => new Date(log.timestamp).getTime());
    const sorted = times.every((time, i) => Number.isFinite(time) && (i === 0 || time >= times[i - 1]));

    return (charge: Charge): [number, boolean] | null => {
        const start = charge.getStartDate().getTime();
        if (!Number.isFinite(start) || start < times[0]) return null;

        const index = sorted ? lowerBound(times, start) : times.findIndex(time => time >= start);
        const reading = history[index];
        if (!reading) return null;

        // Un relevé après la fin reste fiable si le précédent donne le même kilométrage.
        const afterEnd = times[index] > charge.getEndDate().getTime();
        if (!afterEnd) return [reading.mileage, false];
        let previous = sorted ? index - 1 : times.length - 1;
        while (previous >= 0 && (times[previous] >= start || Number.isNaN(times[previous]))) previous--;
        return [reading.mileage, history[previous]?.mileage !== reading.mileage];
    };
}

function lowerBound(times: number[], start: number): number {
    let low = 0;
    let high = times.length;
    while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (times[mid] < start) low = mid + 1;
        else high = mid;
    }
    return low;
}
