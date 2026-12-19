import { subTitle, subTitle3 } from "../../kelec-model/view/Titles";
import { View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { useContext } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import Slider from "../../kelec-model/view/Slider";
import { spacerM } from "../../kelec-model/view/Spacers";

import KelecCard from "../../kelec-model/view/Card";
import { CommonStyles } from "../../kelec-model/view/Styles";

type ChargeLimitSliderProps = {
    chargingLimit: number;
    setChargingLimit: (limit: number) => void;
}

const POWER_ESTIMATE_HINT_KEY = "chargingLimitUsedForPowerEstimate";

const ChargeLimitSlider = (props: ChargeLimitSliderProps) => {
    const { languageHandler } = useContext(MainContext);

    const { chargingLimit, setChargingLimit } = props;
    // Shown once the text is translated: a missing key comes back unchanged.
    const powerEstimateHint = languageHandler.getTranslation(POWER_ESTIMATE_HINT_KEY);

    return (
        <View
            style={{
                gap: spacerM
            }}
        >
            <Text
                style={subTitle}
            >
                {languageHandler.getTranslation("chargingLimitSetInTheCar")}
            </Text>
            <KelecCard variant="surface">
                <View style={
                    [
                        CommonStyles.container,
                        {
                            paddingVertical: spacerM
                        }
                    ]
                }>
                    <Slider
                        sliderLevel={chargingLimit}
                        setSliderLevel={setChargingLimit}
                        stepper={5}
                        testID="chargingLimitSlider"
                        minimum={50}
                    />
                </View>
            </KelecCard>
            {powerEstimateHint !== POWER_ESTIMATE_HINT_KEY && (
                <Text testID="chargingLimitPowerEstimateHint" style={subTitle3}>
                    {powerEstimateHint}
                </Text>
            )}
        </View>
    )
};


export default ChargeLimitSlider;
