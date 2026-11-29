import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "react-native";
import { renderHook, waitFor } from "@testing-library/react-native";
import { useCarImages } from "../../../src/packages/kelec-profile/controllers/useCarImages";

beforeEach(async () => {
    await AsyncStorage.clear();
});

afterEach(() => {
    jest.restoreAllMocks();
});

test('charge les photos et leurs proportions', async () => {
    await AsyncStorage.setItem('vin1/image', 'photo1');
    jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(400, 200));

    const { result } = renderHook(() => useCarImages(['vin1', 'vin2']));
    await waitFor(() => expect(result.current).toBeDefined());

    expect(result.current?.get('vin1')).toEqual({ uri: 'data:image/jpeg;base64,photo1', aspect: 2 });
    // sans photo : pas de proportions (l'image volante prend la taille de base)
    expect(result.current?.get('vin2')).toEqual({ uri: 'data:image/jpeg;base64,', aspect: undefined });
});

test('sans proportions lisibles, la photo est quand même chargée', async () => {
    await AsyncStorage.setItem('vin1/image', 'photo1');
    jest.spyOn(Image, 'getSize').mockImplementation((_uri, _success, failure) => failure?.(new Error('illisible')));

    const { result } = renderHook(() => useCarImages(['vin1']));
    await waitFor(() => expect(result.current?.get('vin1')).toEqual({ uri: 'data:image/jpeg;base64,photo1', aspect: undefined }));
});
