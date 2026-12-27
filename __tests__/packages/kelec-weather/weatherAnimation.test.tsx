import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, useAppState } from "react-native";
import { Weather, WeatherAnimation } from "../../../src/packages/kelec-weather";
import { weatherScene } from "../../../src/packages/kelec-weather/models/weatherScene";

const weather = (conditionCode?: number, isDay = true): Weather => ({
    temperatureC: 4, iconUrl: null, conditionCode, isDay,
});

test('ciel dégagé ou partiellement couvert selon l’heure à la position de la voiture', () => {
    expect(weatherScene(weather(1000))).toMatchObject({ sky: 'sun' });
    expect(weatherScene(weather(1000, false))).toMatchObject({ sky: 'stars' });
    expect(weatherScene(weather(1003, false))).toEqual({ sky: 'stars', partlyCloudy: true });
});

test.each([
    [1009, { sky: 'clouds' }],
    [1135, { sky: 'fog' }],
    [1024, { sky: 'dust' }],
    [1153, { precipitation: 'rain', intensity: 'light' }],
    [1189, { precipitation: 'rain' }],
    [1246, { precipitation: 'rain', intensity: 'heavy' }],
    [1117, { precipitation: 'snow', intensity: 'heavy' }],
    [1204, { precipitation: 'sleet' }],
    [1237, { precipitation: 'ice' }],
    [1087, { sky: 'storm' }],
    [1276, { sky: 'storm', precipitation: 'rain' }],
    [1282, { sky: 'storm', precipitation: 'snow' }],
] as const)('condition WeatherAPI %i', (code, expected) => {
    expect(weatherScene(weather(code))).toMatchObject(expected);
});

test('pas de décor avec une ancienne entrée de cache ou une condition inconnue', () => {
    expect(weatherScene({ temperatureC: 8, iconUrl: 'https://x/icon.png' })).toBeNull();
    expect(weatherScene(weather(9999))).toBeNull();
});

test('la pluie et les éclairs suivent la météo et laissent les gestes à la page', async () => {
    const { rerender } = render(<WeatherAnimation weather={weather(1276)} />);
    expect((await screen.findByTestId('weatherSky')).props.pointerEvents).toBe('none');
    expect(screen.getByTestId('weatherPrecipitation').props.pointerEvents).toBe('none');
    expect(screen.getByTestId('weatherLightning')).toBeDefined();

    rerender(<WeatherAnimation weather={weather(1183)} />);
    expect(screen.queryByTestId('weatherLightning')).toBeNull();
    expect(screen.getByTestId('weatherPrecipitation')).toBeDefined();

    rerender(<WeatherAnimation weather={weather(1000)} />);
    expect(screen.queryByTestId('weatherPrecipitation')).toBeNull();
    expect(screen.getByTestId('weatherSky')).toBeDefined();
});

test('suspend les effets en arrière-plan et avec la réduction des animations', async () => {
    const motion = jest.mocked(AccessibilityInfo.addEventListener);
    const { rerender } = render(<WeatherAnimation weather={weather(1276)} />);
    await screen.findByTestId('weatherLightning');
    const onMotion = motion.mock.lastCall![1] as (value: boolean) => void;

    jest.mocked(useAppState).mockReturnValueOnce('background');
    rerender(<WeatherAnimation weather={weather(1276)} />);
    expect(screen.queryByTestId('weatherSky')).toBeNull();
    rerender(<WeatherAnimation weather={weather(1276)} />);
    expect(screen.getByTestId('weatherLightning')).toBeDefined();
    act(() => onMotion(true));
    expect(screen.queryByTestId('weatherLightning')).toBeNull();
    expect(screen.queryByTestId('weatherPrecipitation')).toBeNull();
});
