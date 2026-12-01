import { useColorScheme } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getBlackColour } from "../../../lib/graphics/utils";
import FloatingPill, { FLOATING_PILL_ICON_SIZE } from "../../kelec-model/view/FloatingPill";

type Props = {
    readonly testID: string;
    readonly onPress: () => void;
};

/** Pastille ronde qui recentre la carte sur la voiture. */
function RecenterButton({ testID, onPress }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    return (
        <FloatingPill testID={testID} onPress={onPress} round>
            <Icon name="near-me" color={getBlackColour(isDarkMode)} size={FLOATING_PILL_ICON_SIZE} />
        </FloatingPill>
    );
}

export default RecenterButton;
