import { act, renderHook } from "@testing-library/react-native";
import { IMAGES_SHOWN_TIMEOUT_MS, useShownImages } from "../../../src/packages/kelec-profile/controllers/useShownImages";

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

test('le rappel est stable par place et par voiture', () => {
    const { result } = renderHook(() => useShownImages());
    expect(result.current.onImageShown(0, 'vin1')).toBe(result.current.onImageShown(0, 'vin1'));
    expect(result.current.onImageShown(0, 'vin1')).not.toBe(result.current.onImageShown(1, 'vin1'));
});

test('attend que chaque voiture soit affichée à sa place', async () => {
    const { result } = renderHook(() => useShownImages());
    const done = jest.fn();
    result.current.waitForImagesShown(['vin2', 'vin1']).then(done);

    // vin1 est affichée, mais à l'ancienne place : ça ne compte pas
    result.current.onImageShown(0, 'vin1')(true);
    result.current.onImageShown(0, 'vin2')(true);
    await act(async () => jest.advanceTimersByTime(50));
    expect(done).not.toHaveBeenCalled();

    result.current.onImageShown(1, 'vin1')(true);
    await act(async () => jest.advanceTimersByTime(50));
    expect(done).toHaveBeenCalled();
});

test('une image de nouveau en chargement n\'est plus affichée', async () => {
    const { result } = renderHook(() => useShownImages());
    result.current.onImageShown(0, 'vin1')(true);
    result.current.onImageShown(0, 'vin1')(false);

    const done = jest.fn();
    result.current.waitForImagesShown(['vin1']).then(done);
    await act(async () => jest.advanceTimersByTime(50));
    expect(done).not.toHaveBeenCalled();

    // au-delà du délai, on n'attend plus
    await act(async () => jest.advanceTimersByTime(IMAGES_SHOWN_TIMEOUT_MS));
    expect(done).toHaveBeenCalled();
});
