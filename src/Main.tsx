import { Modal, StyleSheet, View } from "react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import FullScreenLoading from "./FullScreenLoading";
import MainContext from "./lib/Contexts/MainContext";
import LanguageHandler from "./lib/model/localization/languageHandler";
import Home from "./screen/loggedIn/Home";
import StorageHandler from "./lib/storage/storageHandler";
import UserAccount from "./lib/clients/accounts/userAccount";
import WelcomeScreen from "./WelcomeScreen";
import { AppErrorBoundary } from "./AppErrorBoundary";
import LoginEntryView from "./packages/kelec-login/views/LoginEntryView";
import AppPreferences from "./lib/appPreferences/model/appPreferences";
import KelecApiHandler from "./lib/clients/kelec-api/kelecApiHandler";
import Text from "./screen/Common/CustomText";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useTheme } from "@react-navigation/native";
import { PreferencesRepository, applyColorTheme } from "./packages/kelec-preferences";
import { AccountRepository } from "./packages/kelec-garage";
import { useSurfaceColours } from "./packages/kelec-model/view/surfaces";

export enum ViewsAvailable {
    LOGIN = 'LOGIN',
    LOADING = 'LOADING',
    LOGGEDIN = 'LOGGEDIN'
}

function Main(): React.JSX.Element {
    const theme = useTheme();

    const [_, setTest] = useState<string>(''); // NOSONAR

    // if the onboarding modal should be shown
    const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

    // the current view of the app
    const [currentView, setCurrentView] = useState(ViewsAvailable.LOADING);

    // to current user on the app
    const [currentUser, setCurrentUser] = useState<UserAccount>(() => new UserAccount([]));
    // to store the app preferences
    const [appPreferences, setAppPreferences] = useState<AppPreferences>(() => new AppPreferences());

    // to store message from kelec api
    const [message, setMessage] = useState<string | null>(null);

    const [storageHandler] = useState(() => new StorageHandler());
    const [languageHandler] = useState(() => new LanguageHandler());

    // to check if user has already seen the onboarding
    const checkOnboarding = useCallback(async (): Promise<void> => {
        const hasSeenOnboarding = await storageHandler.getHasSeenOnboarding();
        setShowOnboarding(!hasSeenOnboarding);
    }, [storageHandler]);

    // to reload the user from the storage and update the current view
    const reloadUser = useCallback(async (): Promise<void> => {

        const user = await AccountRepository.load();
        if (user) {
            setCurrentUser(user);
            setCurrentView(ViewsAvailable.LOGGEDIN);
            setTest(''); // IF REMOVED ALL TESTS WILL FAIL (like why ??)
            return;
        }
        setCurrentUser(new UserAccount([]));
        setCurrentView(ViewsAvailable.LOGIN);
    }, []);

    // to reload the app preferences from the storage
    const reloadAppPreferences = useCallback(async (): Promise<void> => {
        setAppPreferences(await PreferencesRepository.get());
    }, []);

    useEffect(() => {
        const pkg = require('../package.json');
        new KelecApiHandler().getMessage(pkg.version, languageHandler.getLanguage()).then(result => {
            if (result) setMessage(result);
        });
        checkOnboarding();
        reloadUser();
        reloadAppPreferences();
    }, [languageHandler, checkOnboarding, reloadUser, reloadAppPreferences]);

    useEffect(() => {
        applyColorTheme(appPreferences.colorTheme);
    }, [appPreferences.colorTheme]);

    // Opening a modal leaves the underlying navigation tree in place.
    const screen = useMemo(() => {
        switch (currentView) {
            case ViewsAvailable.LOGIN:
                return <LoginEntryView />;
            case ViewsAvailable.LOGGEDIN:
                return <Home />;
            case ViewsAvailable.LOADING:
                return <StartupLoading />;
        }
    }, [currentView]);

    // the values of the main context used by the children props
    const mainContextValues = useMemo(() => ({
        languageHandler,
        currentUser,
        reloadUser,
        storageHandler,
        appPreferences,
        reloadAppPreferences,
        checkOnboarding,
        setCurrentView
    }), [languageHandler, currentUser, reloadUser, storageHandler, appPreferences, reloadAppPreferences, checkOnboarding]);

    return (
        <AppErrorBoundary>
            <MainContext.Provider value={mainContextValues}>
                <Modal
                    visible={!!message}
                    animationType='fade'
                    transparent
                    onRequestClose={() => {
                    }}
                >
                    <SafeAreaProvider>
                        <View
                            testID="messageView"
                            style={{
                                flex: 1,
                                backgroundColor: 'rgba(0,0,0,0.8)',
                                justifyContent: 'center',
                                alignItems: 'center'
                            }}>
                            <View style={{
                                backgroundColor: theme.colors.background,
                                padding: 20,
                                borderRadius: 10
                            }}>
                                <Text>{message}</Text>
                            </View>
                        </View>
                    </SafeAreaProvider>
                </Modal>
                <Modal visible={showOnboarding} animationType='slide'>
                    <SafeAreaProvider>
                        <WelcomeScreen />
                    </SafeAreaProvider>
                </Modal>
                <View testID='appView' style={{ flex: 1, backgroundColor: theme.colors.background }}>
                    {screen}
                </View>
            </MainContext.Provider>
        </AppErrorBoundary>
    );
}


/** Démarrage : rien n'est encore affiché derrière le chargement, il pose donc le fond des écrans. */
function StartupLoading(): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={[styles.startup, { backgroundColor: colours.background }]}>
            <FullScreenLoading />
        </View>
    );
}

const styles = StyleSheet.create({
    startup: { flex: 1 },
});

export default Main;