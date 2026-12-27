import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet, useAppState, ViewStyle } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";
import { Weather, WeatherAnimation } from "../../../src/packages/kelec-weather";
import { weatherScene } from "../../../src/packages/kelec-weather/models/weatherScene";

const mockUseColorScheme = jest.fn(() => 'light');
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
    __esModule: true,
    default: () => mockUseColorScheme(),
}));

afterEach(() => mockUseColorScheme.mockReturnValue('light'));

const weather = (conditionCode?: number, isDay = true): Weather => ({
    temperatureC: 4, iconUrl: null, conditionCode, isDay,
});

test('ciel dégagé ou partiellement couvert selon l’heure à la position de la voiture', () => {
    expect(weatherScene(weather(1000))).toMatchObject({ sky: 'sun' });
    expect(weatherScene(weather(1000, false))).toMatchObject({ sky: 'stars' });
    expect(weatherScene(weather(1003, false))).toEqual({ sky: 'stars', partlyCloudy: true });
});

test('sans information jour/nuit, seuls les nuages sont affichés', () => {
    const unknownTime = (conditionCode: number): Weather => ({ temperatureC: 4, iconUrl: null, conditionCode });
    expect(weatherScene(unknownTime(1000))).toBeNull();
    expect(weatherScene(unknownTime(1003))).toEqual({ sky: 'clouds' });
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

const drops = () => screen.getByTestId('weatherPrecipitation').children
    .map(drop => StyleSheet.flatten((drop as ReactTestInstance).props.style));

test('le nombre de gouttes suit l’intensité de la pluie', async () => {
    const { rerender } = render(<WeatherAnimation weather={weather(1183)} />);
    await screen.findByTestId('weatherPrecipitation');
    const light = drops().length;
    rerender(<WeatherAnimation weather={weather(1189)} />);
    const medium = drops().length;
    rerender(<WeatherAnimation weather={weather(1195)} />);
    expect(light).toBeLessThan(medium);
    expect(medium).toBeLessThan(drops().length);
});

test('la pluie est allongée, la neige et la grêle sont rondes, le grésil mélange les deux', async () => {
    const isRound = ({ width, height }: ViewStyle) => width === height;
    const { rerender } = render(<WeatherAnimation weather={weather(1189)} />);
    await screen.findByTestId('weatherPrecipitation');
    expect(drops().some(isRound)).toBe(false);
    for (const code of [1219, 1237]) {
        rerender(<WeatherAnimation weather={weather(code)} />);
        expect(drops().every(isRound)).toBe(true);
    }
    rerender(<WeatherAnimation weather={weather(1207)} />);
    expect(drops().filter(isRound)).toHaveLength(drops().length / 2);
});

test('les précipitations restent visibles sur les deux thèmes', async () => {
    const colours = () => [...new Set(drops().map(({ backgroundColor }) => backgroundColor))];
    const { unmount } = render(<WeatherAnimation weather={weather(1207)} />);
    await screen.findByTestId('weatherPrecipitation');
    expect(colours()).toEqual(['#B3CDE3', '#3A709E']);
    unmount();

    mockUseColorScheme.mockReturnValue('dark');
    render(<WeatherAnimation weather={weather(1207)} />);
    await screen.findByTestId('weatherPrecipitation');
    expect(colours()).toEqual(['#E1F4FF']);
});

test.each(['light', 'dark'])('chaque ciel a son décor (thème %s)', async scheme => {
    mockUseColorScheme.mockReturnValue(scheme);
    const { rerender } = render(<WeatherAnimation weather={weather(1000)} />);
    await screen.findByTestId('weatherSky');
    const decors = [weather(1000), weather(1003), weather(1000, false), weather(1009), weather(1135), weather(1024), weather(1087)]
        .map(value => {
            rerender(<WeatherAnimation weather={value} />);
            return JSON.stringify(screen.toJSON());
        });
    expect(new Set(decors).size).toBe(decors.length);
});

describe('réglage de réduction des animations', () => {
    const isReduceMotionEnabled = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);

    test('aucun décor si le réglage est illisible', async () => {
        isReduceMotionEnabled.mockRejectedValueOnce(new Error('indisponible'));
        render(<WeatherAnimation weather={weather(1276)} />);
        await act(async () => {});
        expect(screen.queryByTestId('weatherSky')).toBeNull();
    });

    test('un changement du réglage prime sur la lecture initiale, plus lente', async () => {
        let resolveInitial!: (value: boolean) => void;
        isReduceMotionEnabled.mockReturnValueOnce(new Promise(resolve => { resolveInitial = resolve; }));
        render(<WeatherAnimation weather={weather(1276)} />);
        const onMotion = jest.mocked(AccessibilityInfo.addEventListener).mock.lastCall![1] as (value: boolean) => void;
        act(() => onMotion(true));
        await act(async () => resolveInitial(false));
        expect(screen.queryByTestId('weatherSky')).toBeNull();
    });
});
