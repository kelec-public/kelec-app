import { Weather } from "./Weather";

export type WeatherScene = {
    sky: 'sun' | 'stars' | 'clouds' | 'fog' | 'dust' | 'storm';
    precipitation?: 'rain' | 'snow' | 'sleet' | 'ice';
    intensity?: 'light' | 'heavy';
    partlyCloudy?: boolean;
};

// Codes de https://www.weatherapi.com/docs/weather_conditions.json
export function weatherScene({ conditionCode: code, isDay }: Weather): WeatherScene | null {
    if (code === undefined) return null;
    if (code === 1000 || code === 1003) {
        if (isDay === undefined) return code === 1003 ? { sky: 'clouds' } : null;
        return { sky: isDay ? 'sun' : 'stars', partlyCloudy: code === 1003 };
    }
    if ([1006, 1009].includes(code)) return { sky: 'clouds' };
    if ([1012, 1030, 1033, 1036, 1039, 1042, 1135, 1147].includes(code)) return { sky: 'fog' };
    if ([1015, 1018, 1021, 1024, 1027, 1045, 1048].includes(code)) return { sky: 'dust' };
    if (code === 1087) return { sky: 'storm' };
    if ([1273, 1276, 1279, 1282].includes(code)) {
        return {
            sky: 'storm',
            precipitation: code === 1279 || code === 1282 ? 'snow' : 'rain',
            intensity: code === 1273 || code === 1279 ? 'light' : 'heavy',
        };
    }

    const sky = 'clouds';
    if ([1063, 1072, 1150, 1153, 1168, 1180, 1183, 1198, 1240].includes(code)) {
        return { sky, precipitation: 'rain', intensity: 'light' };
    }
    if ([1171, 1186, 1189].includes(code)) return { sky, precipitation: 'rain' };
    if ([1192, 1195, 1201, 1243, 1246].includes(code)) return { sky, precipitation: 'rain', intensity: 'heavy' };
    if ([1066, 1210, 1213, 1255].includes(code)) return { sky, precipitation: 'snow', intensity: 'light' };
    if ([1216, 1219].includes(code)) return { sky, precipitation: 'snow' };
    if ([1114, 1117, 1222, 1225, 1258].includes(code)) return { sky, precipitation: 'snow', intensity: 'heavy' };
    if ([1069, 1204, 1249].includes(code)) return { sky, precipitation: 'sleet', intensity: 'light' };
    if ([1207, 1252].includes(code)) return { sky, precipitation: 'sleet', intensity: 'heavy' };
    if ([1237, 1261, 1264].includes(code)) return { sky, precipitation: 'ice' };
    return null;
}
