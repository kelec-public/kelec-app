const formatTime = (date: Date): string =>
    date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const formatShortDate = (date: Date): string =>
    date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: '2-digit' });

/**
 * Période d'une charge, au format de l'appareil :
 * même jour « 08:00 - 11:22 (04/07/25) », sinon « 15:41 (04/07/25) - 19:03 (05/07/25) ».
 */
export const formatChargePeriod = (start: Date, end: Date): string => {
    const sameDay = start.toDateString() === end.toDateString();
    return sameDay
        ? `${formatTime(start)} - ${formatTime(end)} (${formatShortDate(start)})`
        : `${formatTime(start)} (${formatShortDate(start)}) - ${formatTime(end)} (${formatShortDate(end)})`;
};

/** Jour d'une charge, en toutes lettres (« Mardi 23 décembre 2023 »), dans la langue de l'app. */
export const formatChargeDay = (date: Date, language: string): string => {
    const day = date.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return day.charAt(0).toUpperCase() + day.slice(1);
};

/**
 * Heures d'une charge : « 15:59 → 18:20 », ou avec le jour de fin s'il change (« 22:10 → 24 déc. 06:30 »).
 */
export const formatChargeHours = (start: Date, end: Date, language: string): string => {
    if (start.toDateString() === end.toDateString()) return `${formatTime(start)} → ${formatTime(end)}`;
    const endDay = end.toLocaleDateString(language, { day: 'numeric', month: 'short' });
    return `${formatTime(start)} → ${endDay} ${formatTime(end)}`;
};
