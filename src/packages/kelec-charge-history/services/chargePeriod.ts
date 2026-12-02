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
