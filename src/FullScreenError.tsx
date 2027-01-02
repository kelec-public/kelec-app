import { View, StyleSheet, useWindowDimensions } from "react-native";
import Text from "./screen/Common/CustomText";
import { useContext } from "react";
import MainContext from "./lib/Contexts/MainContext";
import { cardSpacing, surfaces, useSurfaceColours } from "./packages/kelec-model/view/surfaces";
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
    /** E-mail du compte de la voiture, rappelé quand elle n'est pas appairée. */
    readonly accountEmail?: string;
}

/** Largeur d'écran (en points) pour laquelle les tailles de texte ci-dessous sont prévues. */
const REFERENCE_WIDTH = 390;

/** Facteur appliqué aux textes selon la largeur de l'écran ; la taille de police du système s'y ajoute. */
const textScaleFor = (screenWidth: number): number => Math.min(1.15, Math.max(0.85, screenWidth / REFERENCE_WIDTH));

const scaled = (fontSize: number, lineHeight: number, scale: number) => ({ fontSize: fontSize * scale, lineHeight: lineHeight * scale });

function FullScreenError({ message, carMaker, accountEmail }: FullScreenErrorProps): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    const colours = useSurfaceColours();
    const scale = textScaleFor(useWindowDimensions().width);
    const errorKey = getErrorMessage(message);
    const showAccount = errorKey === 'unpairedCarRequest' && !!accountEmail;
    return (
        <View testID="errorView" style={styles.container}>
            <ErrorIllustration errorKey={errorKey} color={colours.text} size={112 * scale} />
            <Text testID="errorMessage" style={[styles.message, scaled(15, 22, scale), { color: colours.text }]}>
                {getErrorText(message, languageHandler, carMaker)}
            </Text>
            {showAccount && (
                <View style={[styles.reminder, { backgroundColor: colours.card }]}>
                    <Text testID="errorAccount" style={[styles.account, scaled(13, 19, scale), { color: colours.secondaryText }]}>
                        {/* l'adresse a sa propre ligne, pour ne pas être coupée au milieu */}
                        {languageHandler.getTranslation('accountReminder').replace(/\s*\{email\}/, () => `\n${accountEmail}`)}
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: cardSpacing.inset,
        paddingVertical: cardSpacing.inset * 2,
        gap: cardSpacing.gap,
    },
    message: {
        textAlign: 'center',
        maxWidth: 340,
    },
    reminder: {
        ...surfaces.inset,
        maxWidth: 340,
        marginTop: 6,
        paddingHorizontal: cardSpacing.inset,
        paddingVertical: 10,
    },
    account: {
        textAlign: 'center',
    },
});

export default FullScreenError;
export { getErrorMessage, getErrorText, textScaleFor };
