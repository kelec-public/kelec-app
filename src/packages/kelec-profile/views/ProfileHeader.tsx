import { useContext } from "react";
import { View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import commonStyles from "../../../lib/graphics/commonStyle";

/** Titre de l'onglet « Compte ». Les boutons (ajouter, modifier l'ordre) sont en bas de l'écran. */
function ProfileHeader(): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={commonStyles.paddingHorizontal}>
            <Text style={commonStyles.navTitle}>{languageHandler.getTranslation("account")}</Text>
        </View>
    );
}

export default ProfileHeader;
