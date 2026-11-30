import { useContext } from "react";
import { View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import commonStyles from "../../../lib/graphics/commonStyle";

/** Titre de l'onglet « Réglages ». */
function SettingsHeader(): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={commonStyles.paddingHorizontal}>
            <Text testID="settingsTitle" style={commonStyles.navTitle}>{languageHandler.getTranslation("settings")}</Text>
        </View>
    );
}

export default SettingsHeader;
