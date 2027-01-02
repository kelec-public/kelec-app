import { StyleSheet, View, ScrollView, RefreshControl } from "react-native";
import { useCallback, useContext, useMemo } from "react";
import MainContext from "../../../../lib/Contexts/MainContext";
import CarModel from "../../../../lib/clients/cars/carModel";
import SummaryCard from "./Elements/SummaryCard";
import CarViewContext from "../../../../lib/Contexts/CarViewContext";
import Account from "../../../../lib/clients/accounts/account";
import FullScreenError, { getErrorMessage, getErrorText } from "../../../../FullScreenError";
import FullScreenLoading from "../../../../FullScreenLoading";
import ChargesSummaryCard from "../../../../packages/kelec-charge-history/views/ChargesSummaryCard";
import { useChargesHistory } from "../../../../packages/kelec-charge-history/controllers/ChargesHistoryProvider";
import { useHvac } from "../../../../packages/kelec-hvac/controllers/HvacProvider";
import { MapCard, useCarLocation } from "../../../../packages/kelec-map";
import { WeatherAnimation } from "../../../../packages/kelec-weather";
import HvacCard from "../../../../packages/kelec-hvac/views/HvacCard";
import BatteryCard from "./Elements/BatteryCard";
import PagerView from "react-native-pager-view";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CarsViewParamList } from "../CarsPageView";
import { TFA_ROUTE } from "../../../../packages/kelec-tfa";
import { useFocusEffect, useIsFocused, useTheme } from '@react-navigation/native';
import { useCarProfile } from "../../../../packages/kelec-car-page/services/useCarProfile";
import { useCarData } from "../../../../packages/kelec-car-page/services/useCarData";
import CarViewHeader from "../../../../packages/kelec-car-page/views/CarViewHeader";
import SoftErrorBanner from "../../../../packages/kelec-car-page/views/SoftErrorBanner";
import { refreshConnectedStatus, retrofitRegistrationCountry } from "../../../../packages/kelec-garage";
import { usePreferences } from "../../../../packages/kelec-preferences";
import { syncWithAppleWatch } from "../../../../packages/kelec-settings/services/appleWatchSync";


type CarViewProps = NativeStackScreenProps<CarsViewParamList, "CarView"> & {
    carModel: CarModel;
    account: Account;
    isActivePage: boolean;
    pagerRef: React.RefObject<PagerView | null>;
    tfaInProgress: React.RefObject<boolean>;
}

function CarView({ carModel, navigation, account, pagerRef, isActivePage, tfaInProgress }: CarViewProps): React.JSX.Element {
    const { languageHandler, currentUser } = useContext(MainContext);
    const { preferences } = usePreferences();

    const { image, carType, reload: reloadProfile } = useCarProfile(carModel);
    // au retour d'un autre écran (ex. modèle de la voiture modifié), on relit le modèle enregistré (l'image se met à jour seule)
    useFocusEffect(useCallback(() => { reloadProfile(); }, [reloadProfile]));

    const onTfaRequired = useCallback(
        (regToken: string) => {
            if (tfaInProgress.current) return;
            tfaInProgress.current = true;
            navigation.navigate(TFA_ROUTE, { regToken, successMessageKey: 'pullToRefreshCarData' });
        },
        [navigation, tfaInProgress],
    );

    // Historique de charge, climatisation et position ne sont synchronisés qu'une fois la batterie récupérée.
    const { history: chargesHistory, sync: syncCharges } = useChargesHistory();
    const { sync: syncHvac } = useHvac();
    const focused = useIsFocused();
    const { sync: syncLocation, isMapVisible, weather } = useCarLocation();
    const onNetworkLoaded = useCallback(async () => {
        // en tâche de fond, sans bloquer le rafraîchissement (ne rejettent jamais) :
        // pays d'immatriculation des voitures ajoutées avant qu'on l'enregistre, et connectedStatus + code modèle (tous les 3 jours)
        retrofitRegistrationCountry(account);
        refreshConnectedStatus(account);
        await Promise.all([syncCharges(), syncHvac(), syncLocation()]);
    }, [syncCharges, syncHvac, syncLocation, account]);

    const { status, errorMessage, softError, dismissSoftError, apiHandler, revision, isRefreshing, refresh } = useCarData({
        carModel,
        account,
        onTfaRequired,
        onNetworkLoaded,
    });

    // Rafraîchissement manuel (bouton ou tirer-pour-rafraîchir) : on renvoie aussi les données à la montre,
    // une fois le chargement fini pour qu'elle reçoive les cookies de session à jour.
    const refreshAndSyncWatch = useCallback(async () => {
        try {
            await refresh();
        } finally {
            syncWithAppleWatch(currentUser, preferences);
        }
    }, [refresh, currentUser, preferences]);

    const carViewContextValues = useMemo(
        () => ({ carModel, image, apiHandler, carType, account }),
        [carModel, image, apiHandler, revision, carType, account],
    );


    return (
        <CarViewContext.Provider value={carViewContextValues} >
            <SafeAreaView style={[styles.flex, {
                backgroundColor: useTheme().colors.background
            }]}
                // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
                edges={['top', 'left', 'right']}>
                {isActivePage && focused && status === 'loaded' && isMapVisible && weather.status === 'loaded' && (
                    <WeatherAnimation weather={weather.weather} />
                )}
                <ScrollView
                    style={[styles.mainScrollView]}
                    // iOS : le contenu défile sous la barre d'onglets flottante, sans que le bas soit caché
                    contentInsetAdjustmentBehavior="automatic"
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefreshing}
                            onRefresh={refreshAndSyncWatch}
                        />
                    }
                >

                    <CarViewHeader
                        carModel={carModel}
                        lastUpdateDate={apiHandler.getLastUpdateDate()}
                        pagerRef={pagerRef}
                        onOpenDonation={() => navigation.navigate('DonationScreen')}
                    />

                    {(status == 'loading') &&
                        <FullScreenLoading />
                    }
                    {(status == 'error') &&
                        <FullScreenError message={errorMessage} carMaker={carModel.getCarmaker()} accountEmail={account.getEmail()} />
                    }
                    {status === 'loaded' && softError !== null && (
                        <SoftErrorBanner
                            errorKey={getErrorMessage(softError)}
                            message={getErrorText(softError, languageHandler, carModel.getCarmaker())}
                            onDismiss={dismissSoftError}
                        />
                    )}
                    {status == 'loaded' && (
                        <View style={{ display: 'flex', gap: 15, paddingBottom: 50 }}>
                            <SummaryCard navigation={navigation} onRefresh={refreshAndSyncWatch} isRefreshing={isRefreshing} />
                            <BatteryCard />
                            <HvacCard refresh={refresh} />
                            {chargesHistory.shouldDisplayChargesCard() && (
                                <ChargesSummaryCard navigation={navigation} />
                            )}
                            {isMapVisible && (
                                <MapCard navigation={navigation} />
                            )}
                        </View>

                    )}
                </ScrollView>

            </SafeAreaView>
        </CarViewContext.Provider>
    )
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    mainScrollView: {
        flex: 1,
    },
    paddingHorizontal: {
        paddingHorizontal: 15,
        marginVertical: 10,
    },
    lastUpdateText: {
        color: 'gray',
    },
    mainView: {
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 12,
        },
        shadowOpacity: 1,
        shadowRadius: 16.00,
        elevation: 24,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        marginTop: 10,
    },
    mainViewContent: {
        paddingHorizontal: 15,
    },


});

export default CarView;
