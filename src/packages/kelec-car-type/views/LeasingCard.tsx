import { useContext } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import { LeasingData } from "../../../lib/clients/cars/carTypes/carType";
import Text from "../../../screen/Common/CustomText";
import DatePickerField from "../../../screen/loggedIn/CarsTab/CarView/Elements/DatePicker";
import SwitchCard from "../../kelec-model/view/SwitchCard";
import SpacedRow from "../../kelec-model/view/SpacedRow";
import { spacerL, spacerM } from "../../kelec-model/view/Spacers";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { BLACK_COLOUR } from "../../kelec-model/lib/colours";
import { subTitle } from "../../kelec-model/view/Titles";

type Props = {
    readonly isError: boolean,
    readonly leasingData: LeasingData | undefined,
    readonly setLeasingData: (leasingData: LeasingData | undefined) => void,
}

/** Carte « ma voiture est en leasing » : dates et kilométrages du contrat. */
const LeasingCard = ({ isError, leasingData, setLeasingData }: Props) => {
    const colours = useSurfaceColours();
    const labelColour = { color: BLACK_COLOUR(colours.isDarkMode) };

    const { languageHandler } = useContext(MainContext);


    const handleLeasingSwitchChange = (enabled: boolean) => {
        setLeasingData(enabled ? {} : undefined);
    };

    return (
        <SwitchCard
            testID="leasingSwitch"
            icon="car-rental"
            label={languageHandler.getTranslation("myCarIsLeasing")}
            value={leasingData !== undefined}
            onValueChange={handleLeasingSwitchChange}
        >
            {leasingData && (
                <View
                    style={{
                        gap: spacerM
                    }}
                >
                    <View style={styles.dates}>
                        <View style={styles.date}>
                            <Text
                                testID="leasingStartDate"
                                style={[subTitle, styles.leftText, labelColour, isError && leasingData.startDate == null && styles.error]}
                            >
                                {languageHandler.getTranslation("leasingStartDate")}
                            </Text>
                            <DatePickerField
                                updateDate={(date: Date) => {
                                    setLeasingData({ ...leasingData, startDate: date })
                                }}
                                dateValue={leasingData?.startDate}
                                placeholder={"start_date"}
                            />
                        </View>
                        <View style={styles.date}>
                            <Text
                                testID="leasingEndDate"
                                style={[subTitle, styles.leftText, labelColour, isError && leasingData.endDate == null && styles.error]}
                            >
                                {languageHandler.getTranslation("leasingEndDate")}
                            </Text>
                            <DatePickerField
                                updateDate={(date: Date) => {
                                    setLeasingData({ ...leasingData, endDate: date })
                                }}
                                dateValue={leasingData?.endDate}
                                placeholder={"end_date"}
                            />
                        </View>

                    </View>
                    <SpacedRow>
                        <Text
                            testID="totalMileageAllowed"
                            style={[subTitle, styles.leftText, labelColour, isError && leasingData.totalMileage == null && styles.error]}
                        >
                            {languageHandler.getTranslation("totalMileageAllowed")}
                        </Text>
                        <View style={styles.mileage}>
                            <TextInput
                                testID="totalMileageAllowedInput"
                                placeholder={languageHandler.getTranslation("1 234")}
                                value={leasingData?.totalMileage?.toString()}
                                onChangeText={(text) => {
                                    // to update
                                    let value = text.replace(/\D/g, '');
                                    const mileage = parseInt(value, 10);
                                    if (!isNaN(mileage)) {
                                        setLeasingData({ ...leasingData, totalMileage: mileage })
                                    } else {
                                        setLeasingData({ ...leasingData, totalMileage: undefined })
                                    }
                                }}
                                style={[styles.input, { backgroundColor: colours.surface, color: colours.text }]}
                                placeholderTextColor={colours.secondaryText}
                                keyboardType="numeric"
                            />
                            <Text>km/mi</Text>
                        </View>
                    </SpacedRow>
                    <SpacedRow>
                        <Text
                            testID="mileageAtStart"
                            style={[subTitle, styles.leftText, labelColour, isError && leasingData.startMileage == null && styles.error]}
                        >
                            {languageHandler.getTranslation("mileageAtStart")}
                        </Text>
                        <View style={styles.mileage}>
                            <TextInput
                                testID="mileageAtStartInput"
                                placeholder={languageHandler.getTranslation("1 234")}
                                value={leasingData?.startMileage?.toString()}
                                onChangeText={(text) => {
                                    // to update
                                    let value = text.replace(/\D/g, '');
                                    const mileage = parseInt(value, 10);
                                    if (!isNaN(mileage)) {
                                        setLeasingData({ ...leasingData, startMileage: mileage })
                                    } else {
                                        setLeasingData({ ...leasingData, startMileage: undefined })
                                    }
                                }}
                                style={[styles.input, { backgroundColor: colours.surface, color: colours.text }]}
                                placeholderTextColor={colours.secondaryText}
                                keyboardType="numeric"
                            />
                            <Text>km/mi</Text>
                        </View>
                    </SpacedRow>
                </View>
            )}
        </SwitchCard>
    )
};

const styles = StyleSheet.create({
    dates: { flexDirection: 'row', gap: spacerL },
    date: { flex: 1, gap: spacerM },
    error: { color: 'red' },
    mileage: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    input: {
        ...surfaces.inset,
        minHeight: 40,
        minWidth: 82,
        paddingHorizontal: spacerM,
    },
    leftText: {
        flexWrap: 'wrap',
        flexShrink: 1
    },
});

export default LeasingCard;