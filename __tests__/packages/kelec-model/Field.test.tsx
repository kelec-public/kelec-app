import { fireEvent, render, screen } from "@testing-library/react-native";
import Field, { FieldType } from "../../../src/packages/kelec-model/view/Field";

const renderField = (fieldType = FieldType.Password) => render(
    <Field
        testID="passwordInput"
        fieldType={fieldType}
        placeholder="Mot de passe"
        value="secret"
        onChangeText={() => { }}
        showPasswordLabel="Afficher"
        hidePasswordLabel="Masquer"
    />
);

test("l'œil affiche puis masque le mot de passe", () => {
    renderField();
    expect(screen.getByTestId('passwordInput').props.secureTextEntry).toBe(true);
    expect(screen.getByLabelText('Afficher')).toBeTruthy();

    fireEvent.press(screen.getByTestId('passwordInputVisibilityToggle'));
    expect(screen.getByTestId('passwordInput').props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText('Masquer')).toBeTruthy();

    fireEvent.press(screen.getByTestId('passwordInputVisibilityToggle'));
    expect(screen.getByTestId('passwordInput').props.secureTextEntry).toBe(true);
});

test("pas d'œil sur un champ qui n'est pas un mot de passe", () => {
    renderField(FieldType.Email);
    expect(screen.queryByTestId('passwordInputVisibilityToggle')).toBeNull();
    expect(screen.getByTestId('passwordInput').props.secureTextEntry).toBe(false);
});
