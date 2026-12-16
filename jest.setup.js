import AsyncStorage from '@react-native-async-storage/async-storage';
import * as sharedPlatformsData from './src/lib/storage/sharedPlatformsData';
import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);

// gestes et animations natifs (déplacement des cartes du détail d'une charge)
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

jest.mock("@react-native-async-storage/async-storage", () =>
    require("@react-native-async-storage/async-storage/jest"),
);

jest.mock('./src/lib/model/localization/languageHandler', () => ({
    __esModule: true,
    default: jest.fn().mockImplementation(() => {
        const localization = require('./src/lib/model/localization/localizations.json');
        const fr = localization["fr"];
        return {
            getAppLanguage: jest.fn().mockImplementation(() => {
                return "fr";
            }),
            loadLanguageFile: jest.fn().mockImplementation(() => {
                return fr;
            }),
            getTranslation: jest.fn().mockImplementation((key) => {
                return fr[key] || key;
            }),
            getLanguage: jest.fn().mockImplementation(() => { return "fr"; })
        };
    })
}));


jest.mock('./src/lib/clients/kelec-api/kelecApiHandler', () => ({
    __esModule: true,
    default: jest.fn().mockImplementation(() => {
        return {
            getMessage: jest.fn().mockResolvedValue(null),
            submitFormResponse: jest.fn().mockResolvedValue(undefined),
        }
    })
}));


jest.mock('react-native-watch-connectivity', () => {
    return {
        sendMessage: jest.fn()
    }
});


jest.mock('react-native-fs', () => {
    // fichiers en mémoire (ex. photo d'origine de la voiture) ; readFile renvoie undefined pour un fichier inconnu
    const files = new Map();
    return {
        writeFile: jest.fn((path, content) => {
            files.set(path, content);
            return Promise.resolve(true);
        }),
        readFile: jest.fn(path => Promise.resolve(files.get(path))),
        exists: jest.fn(path => Promise.resolve(files.has(path))),
        mkdir: jest.fn(() => Promise.resolve()),
        unlink: jest.fn(path => {
            files.delete(path);
            return Promise.resolve();
        }),
        DocumentDirectoryPath: 'ExternalStorageDirectoryPath',
    };
});

jest.mock('@react-native-documents/picker', () => ({
    pick: jest.fn(),
    keepLocalCopy: jest.fn(),
    isErrorWithCode: (error) => error !== null && typeof error === 'object' && 'code' in error,
    errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
    types: { xlsx: 'xlsx', xls: 'xls' },
}));

// galerie photo (image de la voiture, page compte) : annulée par défaut
jest.mock('react-native-image-picker', () => ({
    launchImageLibrary: jest.fn(() => Promise.resolve({ didCancel: true })),
}), { virtual: true });

// recadrage de la photo : l'image enregistrée est une capture du cadre
jest.mock('react-native-view-shot', () => ({
    captureRef: jest.fn(() => Promise.resolve('cropped')),
}), { virtual: true });

jest.mock('react-native-share', () => {
    return {
        open: jest.fn()
    };
})

jest.spyOn(sharedPlatformsData, 'setNativeCryptedData').mockImplementation(
    async (key, value) => {
        await AsyncStorage.setItem(key, value);
    }
);
jest.spyOn(sharedPlatformsData, 'getNativeCryptedData').mockImplementation(
    async (key) => {
        return await AsyncStorage.getItem(key) ?? null;
    }
);
jest.spyOn(sharedPlatformsData, 'clearNativeCryptedData').mockImplementation(
    async (key) => {
        await AsyncStorage.removeItem(key);
    }
);


jest.spyOn(sharedPlatformsData, 'refreshWidget').mockImplementation(jest.fn());


jest.setTimeout(15000); 
// liquid glass : module natif iOS 26, absent des tests -> pastilles classiques
jest.mock('@callstack/liquid-glass', () => {
    const { View } = require('react-native');
    return { LiquidGlassView: View, LiquidGlassContainerView: View, isLiquidGlassSupported: false };
});

// icônes des onglets natifs sur Android : vector-icons les dessine en image via son module natif
jest.mock('react-native-vector-icons/MaterialIcons', () => {
    const Icon = jest.requireActual('react-native-vector-icons/MaterialIcons').default;
    Icon.getImageSourceSync = (name) => ({ uri: `materialicons-${name}` });
    return { __esModule: true, default: Icon };
});
