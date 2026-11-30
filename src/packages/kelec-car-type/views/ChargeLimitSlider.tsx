import { View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { useContext } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import Slider from "../../kelec-model/view/Slider";
import { spacerM } from "../../kelec-model/view/Spacers";
import { subTitle, textBody } from "../../kelec-model/view/Titles";
import KelecCard from "../../kelec-model/view/Card";
import { CommonStyles } from "../../kelec-model/view/Styles";

type ChargeLimitSliderProps = {
    chargingLimit: number;
    setChargingLimit: (limit: number) => void;
    /** La limite est lue dans la voiture : affichée, mais pas modifiable. */
    locked?: boolean;
}

const ChargeLimitSlider = (props: ChargeLimitSliderProps) => {
    const { languageHandler } = useContext(MainContext);

    const { chargingLimit, setChargingLimit, locked = false } = props;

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
            <KelecCard>
                <View style={
                    [
                        CommonStyles.container,
                        {
                            paddingVertical: spacerM,
                            gap: spacerM,
                        }
                    ]
                }>
                    {/* bloqué : le slider ne reçoit plus les gestes */}
                    <View
                        testID={locked ? "chargingLimitLocked" : undefined}
                        pointerEvents={locked ? 'none' : 'auto'}
                        style={locked ? { opacity: 0.5 } : undefined}
                    >
                        <Slider
                            sliderLevel={chargingLimit}
                            setSliderLevel={setChargingLimit}
                            stepper={5}
                            testID="chargingLimitSlider"
                            minimum={50}
                        />
                    </View>
                    {locked && (
                        <Text testID="chargingLimitReadFromTheCar" style={textBody}>
                            {languageHandler.getTranslation("chargingLimitReadFromTheCar")}
                        </Text>
                    )}
                </View>
            </KelecCard>
        </View>
    )
};


export default ChargeLimitSlider;
