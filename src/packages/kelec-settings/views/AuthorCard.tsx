import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { useContext } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import Button from "../../kelec-model/view/Button";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { ExternalLinks, openExternalLink } from "../services/externalLinks";
import { settingsStyles } from "./settingsStyles";

/** Carte du haut : crédits de l'application et bouton « Offrez-moi un café ». */
function AuthorCard(): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={[surfaces.card, styles.card, { backgroundColor: colours.card }]}>
            <View style={styles.credits}>
                <Text style={[settingsStyles.description, { color: colours.text }]}>
                    {languageHandler.getTranslation('developedWith')} <MaterialIcon name="heart" size={14} color="red" />
                </Text>
                <View style={styles.author}>
                    <Text style={[settingsStyles.description, { color: colours.text }]}>{languageHandler.getTranslation('by')}</Text>
                    <TouchableOpacity
                        testID='linkedinButton'
                        onPress={() => openExternalLink(ExternalLinks.AUTHOR_LINKEDIN)}>
                        <Text style={styles.link}>Kelyan Pegeot Selme</Text>
                    </TouchableOpacity>
                </View>
            </View>
            <Button
                testID="settingsCoffeeButton"
                text={languageHandler.getTranslation('buyMeACoffee')}
                icon="coffee"
                iconPosition="start"
                onPress={() => openExternalLink(ExternalLinks.DONATE)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        padding: cardSpacing.inset,
        gap: 15,
    },
    credits: {
        gap: 4,
    },
    author: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    link: {
        fontFamily: Fonts.regular,
        fontSize: 14,
        color: PRIMARY_COLOUR,
        textDecorationLine: 'underline',
    },
});

export default AuthorCard;
