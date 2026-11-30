import { useContext } from "react";
import { useTheme } from "@react-navigation/native";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from "../../kelec-model/view/Button";
import { ChargePauseResumeAction } from "../models/chargeControlAction";
import { useChargeControlController } from "../controllers/useChargeControlController";
import ChargeControlSheet from "./ChargeControlSheet";

/** Bouton « Mettre en pause » / « Reprendre la charge » de la carte batterie, affiché seulement si la voiture le permet. */
function ChargeControlButton(): React.JSX.Element | null {
    const { languageHandler } = useContext(MainContext);
    const theme = useTheme();
    const { action, sheetAction, isSheetOpen, openSheet, closeSheet, isSending, confirm } = useChargeControlController();

    return (
        <>
            {action !== null && (
                <Button
                    testID="chargeControlButton"
                    onPress={openSheet}
                    buttonStyle={theme.buttons.neutral}
                    icon={action === ChargePauseResumeAction.PAUSE ? "pause" : "play-arrow"}
                    iconPosition="start"
                    text={languageHandler.getTranslation(action === ChargePauseResumeAction.PAUSE ? "pauseCharge" : "resumeCharge")}
                />
            )}
            {sheetAction !== null && (
                <ChargeControlSheet
                    visible={isSheetOpen}
                    action={sheetAction}
                    isSending={isSending}
                    onConfirm={confirm}
                    onClose={closeSheet}
                />
            )}
        </>
    );
}

export default ChargeControlButton;
