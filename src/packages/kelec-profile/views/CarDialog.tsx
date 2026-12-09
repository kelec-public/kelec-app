import { ReactNode, useContext } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from "../../kelec-model/view/Button";
import Dialog from "../../kelec-model/view/Dialog";

type Props = {
    readonly visible: boolean;
    readonly icon: string;
    readonly title: string;
    readonly onClose: () => void;
    readonly onConfirm: () => void;
    /** testID du bouton « Confirmer » ; le bouton de fermeture (croix) prend le même préfixe avec « Cancel ». */
    readonly testIDPrefix: string;
    readonly children: ReactNode;
}

/**
 * Fenêtre d'une action sur une voiture (renommer, supprimer) : la fenêtre de kelec-model (`Dialog`),
 * avec un seul bouton « Confirmer ».
 */
function CarDialog({ visible, icon, title, onClose, onConfirm, testIDPrefix, children }: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);

    return (
        <Dialog
            visible={visible}
            icon={icon}
            title={title}
            onClose={onClose}
            closeTestID={testIDPrefix + 'Cancel'}
            actions={(
                <Button
                    testID={testIDPrefix + 'Confirm'}
                    text={languageHandler.getTranslation("confirm")}
                    onPress={onConfirm}
                />
            )}
        >
            {children}
        </Dialog>
    );
}

export default CarDialog;
