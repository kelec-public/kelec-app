import { StyleSheet, View } from "react-native";
import { useContext } from "react";
import { useTheme } from "@react-navigation/native";
import MainContext from "../../../lib/Contexts/MainContext";
import BottomSheet from "../../../screen/Common/bottomSheet/BottomSheet";
import Button from "../../kelec-model/view/Button";
import Text from "../../../screen/Common/CustomText";
import { ChargePauseResumeAction } from "../models/chargeControlAction";

type Props = {
    readonly visible: boolean;
    readonly action: ChargePauseResumeAction;
    readonly isSending: boolean;
    readonly onConfirm: () => void;
    readonly onClose: () => void;
};

/** Feuille de confirmation avant de mettre en pause ou de reprendre la charge. */
function ChargeControlSheet({ visible, action, isSending, onConfirm, onClose }: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    const theme = useTheme();
    const isPause = action === ChargePauseResumeAction.PAUSE;

    return (
        <BottomSheet
            testID="chargeControlSheet"
            title={languageHandler.getTranslation(isPause ? "pauseCharge" : "resumeCharge")}
            visible={visible}
            onClose={onClose}
        >
            <View style={styles.content}>
                <Text testID="chargeControlDescription">
                    {languageHandler.getTranslation(isPause ? "pauseChargeConfirmation" : "resumeChargeConfirmation")}
                </Text>
                <Button
                    testID="chargeControlConfirmButton"
                    disabled={isSending}
                    isLoading={isSending}
                    onPress={onConfirm}
                    icon={isPause ? "pause" : "play-arrow"}
                    text={languageHandler.getTranslation(isPause ? "pauseCharge" : "resumeCharge")}
                />
                <Button
                    testID="chargeControlCancelButton"
                    disabled={isSending}
                    onPress={onClose}
                    buttonStyle={theme.buttons.neutral}
                    text={languageHandler.getTranslation("cancel")}
                />
            </View>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    content: {
        gap: 10,
        marginTop: 10,
    },
});

export default ChargeControlSheet;
