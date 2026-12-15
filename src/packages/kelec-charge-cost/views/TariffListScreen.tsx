import { useVehicleName } from "../controllers/useVehicleName";
import { useTariffList } from "../controllers/useTariffList";
import TariffListView from "./TariffListView";

type Props = {
    /** Voiture dont on affiche les tarifs. */
    readonly vin: string;
    /** Profil affiché à l'ouverture ; absent : le profil par défaut. */
    readonly profileId?: string;
    readonly onBack: () => void;
    /** Tarif d'un profil ; `tariffId` absent : nouveau tarif. */
    readonly onOpenTariff: (profileId: string, tariffId?: string) => void;
    /** `profileId` absent : nouveau profil. */
    readonly onOpenProfile: (profileId?: string) => void;
};

/** Page des tarifs d'une voiture, par profil de recharge (route `TARIFF_LIST_ROUTE`). */
function TariffListScreen({ vin, profileId, onBack, onOpenTariff, onOpenProfile }: Props): React.JSX.Element | null {
    const {
        settings, selectedProfile, selectProfile, setCurrency, chargingLossText, isChargingLossValid, changeChargingLoss,
    } = useTariffList(vin, profileId);
    const vehicleName = useVehicleName(vin);
    if (!settings || !selectedProfile) return null;

    return (
        <TariffListView
            vehicleName={vehicleName}
            settings={settings}
            profile={selectedProfile}
            onSelectProfile={selectProfile}
            onOpenProfile={onOpenProfile}
            onBack={onBack}
            onSelectCurrency={setCurrency}
            chargingLoss={chargingLossText}
            isChargingLossValid={isChargingLossValid}
            onChangeChargingLoss={changeChargingLoss}
            onEditTariff={id => onOpenTariff(selectedProfile.id, id)}
            onAddTariff={() => onOpenTariff(selectedProfile.id)}
        />
    );
}

export default TariffListScreen;
