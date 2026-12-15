import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  NavigationContainer,
  NavigationIndependentTree, useTheme,
} from '@react-navigation/native';
import CarMakerSelectView from "./Steps/Step1/CarMakerSelectView";
import Account from "../../../lib/clients/accounts/account";
import CredentialsView from "./Steps/Step2/CredentialsView";
import SelectACarView from "./Steps/Step3/SelectACarView";
import { View } from "react-native";
import { useState } from "react";
import { CAR_TYPE_ROUTE, CarTypeRouteParams, CarTypeScreen } from "../../kelec-car-type";
import { TFA_ROUTE, TfaRouteParams, TfaView } from "../../kelec-tfa";
import { useSurfaceColours } from "../../kelec-model/view/surfaces";
import { useAddCarFlow } from "../controllers/useAddCarFlow";

export type LoginEntryParamList = {
  CarMakerSelectView: undefined;
  CredentialsView: undefined;
  SelectACarView: {
    account: Account;
  }
  [TFA_ROUTE]: TfaRouteParams;
  CarModelChoiceStep: {
    vin: string;
  };
  [CAR_TYPE_ROUTE]: CarTypeRouteParams;
}

const LoginEntryView = () => {
  const Stack = createNativeStackNavigator<LoginEntryParamList>();

  // même fond que les étapes (StepLayout « surface ») : pas d'éclair blanc pendant les transitions
  const theme = useTheme();
  const colours = useSurfaceColours();
  const loginNavigationTheme = {
    ...theme,
    colors: {
      ...theme.colors,
      background: colours.background,
    },
  };


  const flow = useAddCarFlow();
  // incrémenté à chaque TFA validé : l'écran identifiants relance alors la connexion
  const [tfaValidations, setTfaValidations] = useState(0);

  return (
    <View testID="loginView" style={{ flex: 1 }}>
      <NavigationIndependentTree>
        <NavigationContainer theme={loginNavigationTheme}>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen name="CarMakerSelectView">
              {props => (
                <CarMakerSelectView
                  selectedCarMaker={flow.carMaker}
                  setSelectedCarMaker={flow.setCarMaker}
                  {...props}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="CredentialsView">
              {props =>
                flow.carMaker ? (
                  <CredentialsView
                    selectedCarMaker={flow.carMaker}
                    setAccount={flow.setAccount}
                    tfaValidations={tfaValidations}
                    {...props}
                  />
                ) : null
              }
            </Stack.Screen>
            <Stack.Screen name={TFA_ROUTE}>
              {props =>
                flow.carMaker ? (
                  <TfaView {...props} onTfaValidated={() => setTfaValidations(count => count + 1)} />
                ) : null
              }
            </Stack.Screen>
            <Stack.Screen name="SelectACarView">
              {props => (
                <SelectACarView
                  selectedVehicle={flow.selectedVehicle}
                  setSelectedVehicle={flow.setSelectedVehicle}
                  {...props}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name={CAR_TYPE_ROUTE}>
              {/* dernière étape : le modèle enregistré, on ajoute la voiture au compte */}
              {props => <CarTypeScreen {...props} onConfirmed={flow.confirm} />}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </NavigationIndependentTree>
    </View>
  );
};

export default LoginEntryView;