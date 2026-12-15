import { surfaces } from "../../kelec-model/view/surfaces";
import { ActivityIndicator, StyleSheet, useColorScheme, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import CustomDropDown, { DropDownData, DropDownType } from "../../../screen/Common/DropDown";
import { useContext, useEffect, useEffectEvent, useState } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import { spacerM } from "../../kelec-model/view/Spacers";

import { BLACK_COLOUR } from "../../kelec-model/lib/colours";

type DropDownViewProps = {
    title: string;
    dropDownType: DropDownType;
    loadOptions: () => Promise<DropDownData[]>;
    onChange: (value: DropDownData) => void;
    value: DropDownData | null;
    listener?: DropDownData,
    error?: boolean;
    testID?: string;
};

enum ViewState {
    LOADING,
    LOADED,
    ERROR
};

/** Menu déroulant dont les options sont chargées de façon asynchrone (rechargées quand `listener` change). */
const AsyncDropDown = (props: DropDownViewProps) => {
    const { languageHandler } = useContext(MainContext);

    const isDarkMode = useColorScheme() === 'dark';

    const [viewState, setViewState] = useState<ViewState>(ViewState.LOADING);

    const { title, dropDownType, loadOptions, value, onChange, listener, error, testID } = props;

    const [dropDownData, setDropDownData] = useState<DropDownData[]>([]);

    const loadData = useEffectEvent(async () => {
        try {
            const data: DropDownData[] = await loadOptions();
            setDropDownData(data);
            setViewState(ViewState.LOADED);
        } catch (cause) {
            console.error(`Unable to load ${title} options:`, cause);
            setViewState(ViewState.ERROR);
        }
    });

    // Seule la sélection parente déclenche un nouveau chargement.
    useEffect(() => {
        loadData();
    }, [listener]);

    const getActualDropDown = () => {
        switch (viewState) {
            case ViewState.LOADING:
                return (
                    <ActivityIndicator />
                )
            case ViewState.LOADED:
                return (
                    <CustomDropDown
                        testID={testID ?? ''}
                        placeholder={languageHandler.getTranslation("selectItem")}
                        onChange={onChange}
                        data={dropDownData}
                        value={value}
                        dropDownType={dropDownType}
                    />
                )
            case ViewState.ERROR:
                return (
                    <Text testID={dropDownType + "Error"}>Error</Text>
                )
        }
    };
    return (
        <View
            style={{
                gap: spacerM,
            }}
        >
            <Text
                style={[surfaces.sectionTitle, { color: BLACK_COLOUR(isDarkMode) }, error && value === null && styles.error]}
                testID={title + "Text"}
            >
                {languageHandler.getTranslation(title)}
            </Text>
            {getActualDropDown()}
        </View>
    )
};


const styles = StyleSheet.create({ error: { color: 'red' } });

export default AsyncDropDown;