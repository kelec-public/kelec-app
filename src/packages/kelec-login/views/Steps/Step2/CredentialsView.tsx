import React, { useContext, RefObject, useEffect, useRef } from "react";
import { findNodeHandle, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import MainContext from "../../../../../lib/Contexts/MainContext";
import { capitlizeFirstLetter } from "../../../../../lib/graphics/utils";
import Account, { CarMaker } from "../../../../../lib/clients/accounts/account";
import Field, { FieldType } from "../../../../kelec-model/view/Field";
import StepLayout from "../../../../kelec-model/view/StepLayout";
import { cardSpacing, surfaces, useSurfaceColours } from "../../../../kelec-model/view/surfaces";
import { TFA_ROUTE } from "../../../../kelec-tfa";
import { useCredentialsController } from "../../../controllers/useCredentialsController";
import { LoginEntryParamList } from "../../LoginEntryView";
import getNativeAutofillModule from "../../../../../specs/NativeAutofillModule";

type Props = NativeStackScreenProps<LoginEntryParamList, 'CredentialsView'> & {
    selectedCarMaker: CarMaker;
    setAccount: (account: Account) => void;
    /** Nombre de TFA validés depuis l'ouverture du parcours : à chaque hausse, on relance la connexion. */
    tfaValidations: number;
}

/** Étape 2 : identifiants du compte constructeur. */
const CredentialsView = ({ selectedCarMaker, setAccount, tfaValidations, navigation }: Props) => {
    const { languageHandler } = useContext(MainContext);

    const controller = useCredentialsController({
        carMaker: selectedCarMaker,
        onLoggedIn: account => {
            setAccount(account);
            navigation.navigate("SelectACarView", { account });
        },
        // pas de message de succès : on relance la connexion dès le retour du TFA (voir tfaValidations)
        onTfaRequired: regToken => navigation.navigate(TFA_ROUTE, { regToken }),
    });

    // Autoremplissage Android (enregistrement des identifiants par le système)
    const AutofillModule = getNativeAutofillModule();
    const colours = useSurfaceColours();
    const emailRef = useRef<TextInput>(null);
    const passwordRef = useRef<TextInput>(null);
    const handleFocus = (ref: RefObject<TextInput> | undefined) => {
        if (!ref?.current) return;
        const tag = findNodeHandle(ref.current);
        if (tag) AutofillModule?.notifyViewEntered(tag);
    };

    const login = async () => {
        const succeeded = await controller.submit();
        if (succeeded) AutofillModule?.commit();
        else AutofillModule?.cancel();
    };

    // TFA validé : l'appareil est enregistré, on se reconnecte avec les mêmes identifiants
    useEffect(() => {
        if (tfaValidations > 0) login();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement à chaque nouveau TFA validé
    }, [tfaValidations]);

    return (
        <StepLayout
            variant="surface"
            testID='credentialsStepView'
            title={languageHandler.getTranslation("addCar")}
            subtitle={languageHandler.getTranslation("loginWith") + " " + capitlizeFirstLetter(selectedCarMaker)}
            helpText={languageHandler.getTranslation("loginToCarMakerAccountInOrderToFetchInfo")}
            nextLabel={languageHandler.getTranslation("next")}
            isLightLoading={controller.isLoading}
            onPrevious={() => navigation.goBack()}
            onNext={() => { login(); }}
            disableNext={!controller.canSubmit}
            nextButtonTestID="loginButton"
        >
            <View style={[surfaces.card, { backgroundColor: colours.card, padding: cardSpacing.inset, gap: cardSpacing.gap }]}>
                <Field
                    ref={emailRef}
                    testID="emailInput"
                    fieldType={FieldType.Email}
                    label={languageHandler.getTranslation('email')}
                    placeholder={languageHandler.getTranslation('email')}
                    value={controller.email}
                    onFocus={handleFocus}
                    onChangeText={controller.setEmail}
                />
                <Field
                    ref={passwordRef}
                    testID="passwordInput"
                    fieldType={FieldType.Password}
                    label={languageHandler.getTranslation('password')}
                    placeholder={languageHandler.getTranslation('password')}
                    showPasswordLabel={languageHandler.getTranslation('showPassword')}
                    hidePasswordLabel={languageHandler.getTranslation('hidePassword')}
                    value={controller.password}
                    onFocus={handleFocus}
                    onChangeText={controller.setPassword}
                />
            </View>
        </StepLayout>
    );
};

export default CredentialsView;
