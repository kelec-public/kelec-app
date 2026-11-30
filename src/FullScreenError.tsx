import { View, StyleSheet } from "react-native";
import Text from "./screen/Common/CustomText";
import { useContext } from "react";
import MainContext from "./lib/Contexts/MainContext";
import { useTheme } from "@react-navigation/native";
import ErrorIllustration from "./ErrorIllustration";

const getErrorMessage = (message: string) => {
    switch (message) {
        case "account_locked":
            return "accountLocked";
        case "invalid_credentials":
            return "invalidCredentials";
        case "err.func.not.connected":
            return "unauthorizedCarRequest";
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
interface FullScreenErrorProps {
    readonly message: string;
}



function FullScreenError({ message }: FullScreenErrorProps): React.JSX.Element {



    const { languageHandler } = useContext(MainContext);
    const theme = useTheme();
    const errorKey = getErrorMessage(message);
    return <View testID="errorView" style={[styles.loadingSafeArea]} >
        <ErrorIllustration errorKey={errorKey} color={theme.colors.text} />
        <Text testID="errorMessage" style={styles.message}>{languageHandler.getTranslation(errorKey)}</Text>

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
export { getErrorMessage };