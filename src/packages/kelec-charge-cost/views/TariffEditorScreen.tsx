import { useContext } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import { useVehicleName } from "../controllers/useVehicleName";
import { useTariffEditor } from "../controllers/useTariffEditor";
import { profileName } from "../models/ChargeProfile";
import TariffEditorView from "./TariffEditorView";

type Props = {
    /** Voiture dont on saisit un tarif. */
    readonly vin: string;
    /** Profil de recharge du tarif ; absent : le profil par défaut. */
    readonly profileId?: string;
    readonly tariffId?: string;
    readonly onBack: () => void;
    /** Après l'enregistrement ou la suppression (en général : retour à la liste). */
    readonly onDone: () => void;
};

/** Page de saisie d'un tarif (route `TARIFF_EDITOR_ROUTE`). */
function TariffEditorScreen({ vin, profileId, tariffId, onBack, onDone }: Props): React.JSX.Element | null {
    const { languageHandler } = useContext(MainContext);
    const controller = useTariffEditor(vin, profileId, tariffId, onDone);
    const vehicleName = useVehicleName(vin);
    const { settings, profile, draft } = controller;
    if (!settings || !profile || !draft) return null;

    // sous le titre : le profil, puis la voiture
    const subtitle = [profileName(profile, key => languageHandler.getTranslation(key)), vehicleName].filter(Boolean).join(' · ');

    return (
        <TariffEditorView
            vehicleName={subtitle}
            draft={draft}
            tariffs={controller.tariffs}
            currency={settings.currency}
            canDelete={controller.canDelete}
            onChange={controller.updateDraft}
            onSave={controller.save}
            onDelete={controller.remove}
            onBack={onBack}
        />
    );
}

export default TariffEditorScreen;
