import { View, StyleSheet } from "react-native";
import Text from "./screen/Common/CustomText";
import { useContext } from "react";
import MainContext from "./lib/Contexts/MainContext";
import { useTheme } from "@react-navigation/native";
import ErrorIllustration from "./ErrorIllustration";
import LanguageHandler from "./lib/model/localization/languageHandler";
import { CarMaker } from "./lib/clients/accounts/account";

const getErrorMessage = (message: string) => {
    switch (message) {
        case "account_locked":
            return "accountLocked";
        case "invalid_credentials":
            return "invalidCredentials";
        case "err.func.not.connected":
            return "unpairedCarRequest";
        case "err.func.wired.overloaded":
            return "tooManyRequests";
        case "err.func.privacy.on":
        case "err.func.wired.lkcd-authorization.failure":
            return "privacyModeOn";
        case "err.func.wired.notFound":
            return "dataNotYetAvailable";
        case "pending_tfa":
            return "pendingTFA";
        case "server_error":
            return "impossibleToConnectToServer";
        default:
            return message;
    }
};

/** Application du constructeur dans laquelle la voiture doit être appairée. */
const PAIRING_APP: Partial<Record<CarMaker, string>> = {
    [CarMaker.RENAULT]: 'MyRenault',
    [CarMaker.DACIA]: 'MyDacia',
    [CarMaker.ALPINE]: 'MyAlpine',
};

/** Texte traduit de l'erreur, avec le nom de l'application qui correspond à la marque de la voiture. */
const getErrorText = (message: string, languageHandler: LanguageHandler, carMaker: CarMaker = CarMaker.RENAULT): string =>
    languageHandler.getTranslation(getErrorMessage(message))
        .replace('{app}', PAIRING_APP[carMaker] ?? 'MyRenault');

interface FullScreenErrorProps {
    readonly message: string;
    /** Marque de la voiture concernée, si l'erreur vient d'une voiture. */
    readonly carMaker?: CarMaker;
}



function FullScreenError({ message, carMaker }: FullScreenErrorProps): React.JSX.Element {



    const { languageHandler } = useContext(MainContext);
    const theme = useTheme();
    const errorKey = getErrorMessage(message);
    return <View testID="errorView" style={[styles.loadingSafeArea]} >
        <ErrorIllustration errorKey={errorKey} color={theme.colors.text} />
        <Text testID="errorMessage" style={styles.message}>{getErrorText(message, languageHandler, carMaker)}</Text>

    </View>
}

const styles = StyleSheet.create({
    loadingSafeArea: {
        flex: 1,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
        gap: 20
    },
    message: {
        fontSize: 15,
        lineHeight: 21,
        textAlign: 'center',
        maxWidth: 320,
    }
});

export default FullScreenError;
export { getErrorMessage, getErrorText };