import { StatusBarStyle, useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import { Palette } from './_palette';
import { typography } from './typography';
import { ButtonStyle } from './buttonStyles';
import { NavigationBarStyle } from '@zoontek/react-native-navigation-bar';
import Color from 'color';


// Champs propres à Kelec ajoutés au thème de React Navigation (useTheme()).
// Depuis React Navigation 7, le thème se complète dans l'espace de noms global ReactNavigation.
declare global {
    namespace ReactNavigation {
        interface Theme {
            colors: {
                // base React Navigation
                primary: string;
                background: string;
                card: string;
                text: string;
                border: string;
                notification: string;

                //custom
                accent: string;
                primaryContainer: string;
                onPrimaryContainer: string;
                secondaryContainer: string;
                onSecondaryContainer: string;
                powerGreen: string;
                // niveaux de batterie (Figma) : niveau de départ, énergie ajoutée, session V2G
                chargeStart: string;
                chargeAdded: string;
                /** Fin du dégradé des barres du bilan annuel (début : chargeAdded). */
                chargeAddedEnd: string;
                chargeV2G: string;
            };
            sysBar: {
                status: StatusBarStyle;
                navigation: NavigationBarStyle;
            };
            buttons: {
                primary: ButtonStyle,
                neutral: ButtonStyle,
                delete: ButtonStyle,
                donate: ButtonStyle,
            };
        }
    }
}

const primaryButton: ButtonStyle = {
    colors: {
        background: { startColor: Palette.green_400, endColor: Palette.green_500, orientation: 'horizontal' },
        backgroundDisabled: Palette.gray_800,
        backgroundPressed: { startColor: Palette.green_400, endColor: Palette.green_700, orientation: 'horizontal' },
        text: Palette.white,
        textDisabled: Palette.gray_600,
        iconTint: Palette.white,
        loader: Palette.white,
    },
    radius: 10,
    textStyle: typography.button,
};

const whiteButton: ButtonStyle = {
    ...primaryButton,
    colors: {
        background: Palette.white,
        backgroundDisabled: Color(Palette.white).alpha(0.7).toString(),
        text: Palette.black,
        textDisabled: Palette.black,
        iconTint: Palette.black,
        loader: Palette.black,
    },
};

const redButton: ButtonStyle = {
    ...primaryButton,
    colors: {
        ...primaryButton.colors,
        background: Palette.red,
        backgroundDisabled: Color(Palette.red).alpha(0.7).toString(),
    },
};

const yellowButton: ButtonStyle = {
    ...whiteButton,
    colors: {
        ...whiteButton.colors,
        background: Palette.yellow,
        backgroundDisabled: Color(Palette.yellow).alpha(0.7).toString(),
        backgroundPressed: Color(Palette.yellow).alpha(0.8).toString(),
    },
};

const neutralButton: ButtonStyle = {
    ...whiteButton,
    colors: {
        ...whiteButton.colors,
        background: Palette.white,
        backgroundDisabled: Palette.gray_950,
        backgroundPressed: Palette.gray_950,
        textDisabled: Palette.gray_600,
    },
    border: {
        color: Palette.gray_800,
        width: 1,
    },
};


const KLightTheme = {
    ...DefaultTheme,
    colors: {
        ...DefaultTheme.colors,
        background: Palette.gray_950, // getMainInterfaceBackground
        text: Palette.black,
        primaryContainer: Palette.white, // getGrayBackgroundColour
        onPrimaryContainer: Palette.black,
        secondaryContainer: Palette.gray_950, //getGrayWhiteBackgroundColour
        onSecondaryContainer: Palette.black,
        powerGreen: Palette.green_600, // rgb(39,205,65)
        chargeStart: Palette.blue_400,
        chargeAdded: Palette.green_400,
        chargeAddedEnd: Palette.green_500,
        chargeV2G: Palette.orange_400,
    },
    sysBar: {
        status: 'dark-content' as StatusBarStyle,
        navigation: 'dark-content' as NavigationBarStyle,
    },
    buttons: {
        primary: primaryButton,
        neutral: neutralButton,
        delete: redButton,
        donate: yellowButton,
    },
};

const KDarkTheme = {
    ...DarkTheme,
    colors: {
        ...DarkTheme.colors,
        background: Palette.black, // getMainInterfaceBackground
        text: Palette.white,
        primaryContainer: Palette.gray_200, // getGrayBackgroundColour
        onPrimaryContainer: Palette.white,
        secondaryContainer: Palette.gray_200, // getGrayWhiteBackgroundColour
        onSecondaryContainer: Palette.white,
        powerGreen: Palette.green_600, // rgb(39,205,65)
        chargeStart: Palette.blue_400,
        chargeAdded: Palette.green_400,
        chargeAddedEnd: Palette.green_500,
        chargeV2G: Palette.orange_400,
    },
    sysBar: {
        status: 'light-content' as StatusBarStyle,
        navigation: 'light-content' as NavigationBarStyle,
    },
    buttons: {
        primary: primaryButton,
        neutral: {
            ...neutralButton,
            colors: {
                ...neutralButton.colors,
                backgroundDisabled: Palette.gray_300,
                textDisabled: Palette.gray_700,
            },
            border: undefined,
        },
        delete: redButton,
        donate: yellowButton,
    },
};

export const useAutoTheme = () => {
    const scheme = useColorScheme();
    return scheme === 'dark' ? KDarkTheme : KLightTheme;
};
