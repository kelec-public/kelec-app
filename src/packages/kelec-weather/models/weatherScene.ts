import { Weather } from "./Weather";

export type WeatherScene = {
    sky: 'sun' | 'stars' | 'clouds' | 'fog' | 'dust' | 'storm';
    precipitation?: 'rain' | 'snow' | 'sleet' | 'ice';
    intensity?: 'light' | 'heavy';
    partlyCloudy?: boolean;
};

// Codes de https://www.weatherapi.com/docs/weather_conditions.json
// Le ciel dégagé (1000, 1003) dépend de l'heure : il est traité à part.
const scenes: readonly (readonly [codes: readonly number[], scene: WeatherScene])[] = [
    [[1006, 1009], { sky: 'clouds' }],
    [[1012, 1030, 1033, 1036, 1039, 1042, 1135, 1147], { sky: 'fog' }],
    [[1015, 1018, 1021, 1024, 1027, 1045, 1048], { sky: 'dust' }],

    [[1087], { sky: 'storm' }],
    [[1273], { sky: 'storm', precipitation: 'rain', intensity: 'light' }],
    [[1276], { sky: 'storm', precipitation: 'rain', intensity: 'heavy' }],
    [[1279], { sky: 'storm', precipitation: 'snow', intensity: 'light' }],
    [[1282], { sky: 'storm', precipitation: 'snow', intensity: 'heavy' }],

    [[1063, 1072, 1150, 1153, 1168, 1180, 1183, 1198, 1240], { sky: 'clouds', precipitation: 'rain', intensity: 'light' }],
    [[1171, 1186, 1189], { sky: 'clouds', precipitation: 'rain' }],
    [[1192, 1195, 1201, 1243, 1246], { sky: 'clouds', precipitation: 'rain', intensity: 'heavy' }],

    [[1066, 1210, 1213, 1255], { sky: 'clouds', precipitation: 'snow', intensity: 'light' }],
    [[1216, 1219], { sky: 'clouds', precipitation: 'snow' }],
    [[1114, 1117, 1222, 1225, 1258], { sky: 'clouds', precipitation: 'snow', intensity: 'heavy' }],

    [[1069, 1204, 1249], { sky: 'clouds', precipitation: 'sleet', intensity: 'light' }],
    [[1207, 1252], { sky: 'clouds', precipitation: 'sleet', intensity: 'heavy' }],
    [[1237, 1261, 1264], { sky: 'clouds', precipitation: 'ice' }],
];

const sceneByCode = new Map(scenes.flatMap(([codes, scene]) => codes.map(code => [code, scene] as const)));

function clearSky(partlyCloudy: boolean, isDay?: boolean): WeatherScene | null {
    if (isDay === undefined) return partlyCloudy ? { sky: 'clouds' } : null;
    return { sky: isDay ? 'sun' : 'stars', partlyCloudy };
}

export function weatherScene({ conditionCode: code, isDay }: Weather): WeatherScene | null {
    if (code === undefined) return null;
    if (code === 1000 || code === 1003) return clearSky(code === 1003, isDay);
    return sceneByCode.get(code) ?? null;
}
