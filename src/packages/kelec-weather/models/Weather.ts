import { WeatherResponse } from "../types/weatherApi";

/** Météo actuelle à une position. */
export type Weather = {
    temperatureC: number | null;
    iconUrl: string | null;
    // Absents des anciennes entrées du cache.
    conditionCode?: number;
    isDay?: boolean;
};

export const weatherFromResponse = (response: WeatherResponse): Weather => ({
    conditionCode: response.current?.condition?.code,
    isDay: response.current?.is_day === undefined ? undefined : response.current.is_day === 1,
    temperatureC: response.current?.temp_c ?? null,
    iconUrl: response.current?.condition?.icon ? `https:${response.current.condition.icon}` : null,
});

export type WeatherState =
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'loaded'; weather: Weather };
