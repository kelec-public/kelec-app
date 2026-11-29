import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Image } from "react-native";
import CarImage from "../../../src/packages/kelec-profile/views/CarImage";

test('signale quand la photo est affichée, de nouveau en chargement, puis démontée', async () => {
    await AsyncStorage.setItem('vin1/image', 'photo');
    const onShownChange = jest.fn();
    const { unmount } = render(<CarImage vin="vin1" style={{}} onShownChange={onShownChange} />);
    const image = screen.UNSAFE_getByType(Image);
    await waitFor(() => expect(image.props.source.uri).toBe('data:image/jpeg;base64,photo'));

    fireEvent(image, 'loadStart');
    expect(onShownChange).toHaveBeenLastCalledWith(false);
    fireEvent(image, 'load');
    expect(onShownChange).toHaveBeenLastCalledWith(true);

    unmount();
    expect(onShownChange).toHaveBeenLastCalledWith(false);
});

test('une image sans photo n\'est pas « affichée »', () => {
    const onShownChange = jest.fn();
    render(<CarImage vin="sans-photo" style={{}} onShownChange={onShownChange} />);
    fireEvent(screen.UNSAFE_getByType(Image), 'load');
    expect(onShownChange).toHaveBeenLastCalledWith(false);
});
