import PagerView, { PagerViewOnPageSelectedEvent } from "react-native-pager-view";
import { StyleSheet, View } from "react-native";
import { memo, useContext, useEffect, useRef, useState } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import TabBarContext from "../../../lib/Contexts/TabBarContext";
import CarView from "./CarView/CarView";
import createNativeStackNavigator from '../../../lib/graphics/navigation';
import { NavigationContainer, NavigationIndependentTree, NavigationProp, ParamListBase, useIsFocused, useNavigation, useRoute, useTheme } from "@react-navigation/native";
import ChargesHistoryView from "../../../packages/kelec-charge-history/views/ChargesHistoryView";
import { ChargesHistoryProvider } from "../../../packages/kelec-charge-history/controllers/ChargesHistoryProvider";
import { CHARGE_DETAIL_ROUTE, ChargeDetailRouteParams, CHARGES_HISTORY_LAYOUT_ROUTE, CHARGES_HISTORY_ROUTE } from "../../../packages/kelec-charge-history/routes";
import ChargesHistoryLayoutView from "../../../packages/kelec-charge-history/views/layout/ChargesHistoryLayoutView";
import ChargeDetailView from "../../../packages/kelec-charge-history/views/detail/ChargeDetailView";
import { HvacProvider } from "../../../packages/kelec-hvac/controllers/HvacProvider";
import SendCoffeeCard from "./CarView/Elements/SendCoffee";
import { FullScreenMapView, MAP_ROUTE, MapProvider } from "../../../packages/kelec-map";
import { CAR_TYPE_ROUTE, CarTypeRouteParams, CarTypeScreen } from "../../../packages/kelec-car-type";
import { TFA_ROUTE, TfaRouteParams, TfaView } from "../../../packages/kelec-tfa";
import { CHARGES_IMPORT_ROUTE, ChargesImportView } from "../../../packages/kelec-charge-import";
import { useOpenCarRequest } from "../../../packages/kelec-car-shortcuts";
import {
  CHARGE_PROFILE_EDITOR_ROUTE, ChargeProfileEditorRouteParams, ChargeProfileEditorScreen,
  TARIFF_EDITOR_ROUTE, TARIFF_LIST_ROUTE, TariffEditorRouteParams, TariffEditorScreen, TariffListRouteParams, TariffListScreen, TariffRepository,
} from "../../../packages/kelec-charge-cost";
import { CarMaker } from "../../../lib/clients/accounts/account";


export type CarsViewParamList = {
    [MAP_ROUTE]: undefined;
    DonationScreen: undefined;
    [CAR_TYPE_ROUTE]: CarTypeRouteParams;
    CarView: undefined;
    [CHARGES_HISTORY_ROUTE]: undefined;
    [CHARGES_IMPORT_ROUTE]: undefined;
    [TFA_ROUTE]: TfaRouteParams;
    [CHARGE_DETAIL_ROUTE]: ChargeDetailRouteParams;
    [CHARGES_HISTORY_LAYOUT_ROUTE]: undefined;
    [TARIFF_LIST_ROUTE]: TariffListRouteParams;
    [TARIFF_EDITOR_ROUTE]: TariffEditorRouteParams;
    [CHARGE_PROFILE_EDITOR_ROUTE]: ChargeProfileEditorRouteParams;
}

/** Écrans à étapes, avec leurs propres boutons en bas : la barre d'onglets est masquée pendant qu'ils sont affichés. */
const ROUTES_WITHOUT_TAB_BAR: string[] = [CAR_TYPE_ROUTE, CHARGES_IMPORT_ROUTE, TFA_ROUTE];

function CarsPageView(): React.JSX.Element {
    const { currentUser } = useContext(MainContext);
    const { setTabBarHidden } = useContext(TabBarContext);
    const theme = useTheme()

    const Stack = createNativeStackNavigator<CarsViewParamList>();

    // l'ancien tarif commun est recopié une fois sur les voitures déjà là (pas sur celles de la démo, qui n'ont pas de tarif)
    useEffect(() => {
        TariffRepository.migrateToVehicles(currentUser.getCars()
            .map(account => account.getCar())
            .filter(car => car !== undefined && car.getCarmaker() !== CarMaker.DEMO)
            .map(car => car!.getVin()));
    }, [currentUser]);

    // Chaque voiture possède sa propre navigation indépendante de l’onglet.
    const tabFocused = useIsFocused();
    const [activePage, setActivePage] = useState(0);
    const ref = useRef<PagerView>(null);
    const tfaInProgress = useRef(false);

    // Spotlight, raccourci ou widget : onglet des voitures, sur la page de la voiture demandée
    const tabNavigation = useNavigation<NavigationProp<ParamListBase>>();
    const tabRoute = useRoute();
    useOpenCarRequest(vin => {
        const page = currentUser.getCars().findIndex(account => account.getCar()?.getVin() === vin);
        if (page < 0) {
            return;
        }
        tabNavigation.navigate(tabRoute.name);
        ref.current?.setPage(page);
    });

    return (
        <View style={styles.flex} testID="carsPageView">
            <PagerView ref={ref} style={styles.pagerView} initialPage={0} testID="pagerView"
                onPageSelected={(event: PagerViewOnPageSelectedEvent) => setActivePage(event.nativeEvent.position)}>
                {currentUser.getCars().map((account, index) => {
                    const carModel = account.getCar()!;
                    return (
                      <NavigationIndependentTree key={carModel.getVin()}>
                        <ChargesHistoryProvider carModel={carModel} account={account}>
                          <HvacProvider carModel={carModel} account={account}>
                            <MapProvider carModel={carModel} account={account}>
                              <NavigationContainer
                                theme={theme}
                                onStateChange={state => setTabBarHidden(
                                  state !== undefined && ROUTES_WITHOUT_TAB_BAR.includes(state.routes[state.index].name),
                                )}
                              >
                                <Stack.Navigator
                                  screenOptions={{
                                    headerShown: false,
                                  }}
                                >
                                  <Stack.Screen name="CarView">
                                    {props => (
                                      <CarView
                                        {...props}
                                        carModel={carModel}
                                        account={account}
                                        pagerRef={ref}
                                        isActivePage={tabFocused && index === activePage}
                                        tfaInProgress={tfaInProgress}
                                      />
                                    )}
                                  </Stack.Screen>
                                  <Stack.Screen name={TFA_ROUTE}>
                                    {props =>
                                      <TfaView {...props}
                                        onTfaCompleted={() => {
                                          tfaInProgress.current = false;
                                        }} />
                                    }
                                  </Stack.Screen>
                                  <Stack.Screen name={CHARGES_HISTORY_ROUTE}>
                                    {props => (
                                      <ChargesHistoryView
                                        {...props}
                                        onImport={() => props.navigation.navigate(CHARGES_IMPORT_ROUTE)}
                                        onOpenTariffs={() => props.navigation.navigate(TARIFF_LIST_ROUTE, { vin: carModel.getVin() })}
                                        onOpenCharge={chargeStartDate => props.navigation.navigate(CHARGE_DETAIL_ROUTE, { chargeStartDate })}
                                        onCustomize={() => props.navigation.navigate(CHARGES_HISTORY_LAYOUT_ROUTE)}
                                      />
                                    )}
                                  </Stack.Screen>
                                  <Stack.Screen name={CHARGES_HISTORY_LAYOUT_ROUTE}>
                                    {props => <ChargesHistoryLayoutView onBack={() => props.navigation.goBack()} />}
                                  </Stack.Screen>
                                  <Stack.Screen name={CHARGE_DETAIL_ROUTE}>
                                    {props => (
                                      <ChargeDetailView
                                        chargeStartDate={props.route.params.chargeStartDate}
                                        onBack={() => props.navigation.goBack()}
                                        onOpenTariffs={profileId => props.navigation.navigate(TARIFF_LIST_ROUTE, { vin: carModel.getVin(), profileId })}
                                        onAddProfile={() => props.navigation.navigate(CHARGE_PROFILE_EDITOR_ROUTE, { vin: carModel.getVin() })}
                                      />
                                    )}
                                  </Stack.Screen>
                                  {/* tarifs de l'électricité de cette voiture : les mêmes pages que dans Réglages */}
                                  <Stack.Screen name={TARIFF_LIST_ROUTE}>
                                    {props => (
                                      <TariffListScreen
                                        vin={props.route.params.vin}
                                        profileId={props.route.params.profileId}
                                        onBack={() => props.navigation.goBack()}
                                        onOpenTariff={(profileId, tariffId) => props.navigation.navigate(TARIFF_EDITOR_ROUTE, { vin: props.route.params.vin, profileId, tariffId })}
                                        onOpenProfile={profileId => props.navigation.navigate(CHARGE_PROFILE_EDITOR_ROUTE, { vin: props.route.params.vin, profileId })}
                                      />
                                    )}
                                  </Stack.Screen>
                                  <Stack.Screen name={TARIFF_EDITOR_ROUTE}>
                                    {props => (
                                      <TariffEditorScreen
                                        vin={props.route.params.vin}
                                        profileId={props.route.params.profileId}
                                        tariffId={props.route.params.tariffId}
                                        onBack={() => props.navigation.goBack()}
                                        onDone={() => props.navigation.goBack()}
                                      />
                                    )}
                                  </Stack.Screen>
                                  <Stack.Screen name={CHARGE_PROFILE_EDITOR_ROUTE}>
                                    {props => (
                                      <ChargeProfileEditorScreen
                                        vin={props.route.params.vin}
                                        profileId={props.route.params.profileId}
                                        onBack={() => props.navigation.goBack()}
                                        onDone={() => props.navigation.goBack()}
                                      />
                                    )}
                                  </Stack.Screen>
                                  <Stack.Screen name={CHARGES_IMPORT_ROUTE}>
                                    {props => <ChargesImportView onClose={() => props.navigation.goBack()} />}
                                  </Stack.Screen>
                                  <Stack.Screen name={CAR_TYPE_ROUTE}>
                                    {/* modèle enregistré : retour à la page voiture, qui recharge le profil en reprenant le focus */}
                                    {props => <CarTypeScreen {...props} onConfirmed={() => props.navigation.goBack()} />}
                                  </Stack.Screen>
                                  <Stack.Screen
                                    name="DonationScreen"
                                    options={{ presentation: 'modal' }}
                                  >
                                    {(props: any) => <SendCoffeeCard {...props} />}
                                  </Stack.Screen>
                                  <Stack.Screen
                                    name={MAP_ROUTE}
                                    options={{ presentation: 'modal' }}
                                  >
                                    {props => <FullScreenMapView {...props} />}
                                  </Stack.Screen>
                                </Stack.Navigator>
                              </NavigationContainer>
                            </MapProvider>
                          </HvacProvider>
                        </ChargesHistoryProvider>
                      </NavigationIndependentTree>
                    );
                })}

            </PagerView>
        </View>
    )
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    pagerView: {
        flex: 1,
    }
});

export default memo(CarsPageView);