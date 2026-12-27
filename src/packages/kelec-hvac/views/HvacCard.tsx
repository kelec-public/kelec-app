import { StyleSheet, TouchableOpacity, View, Animated, Easing, Platform } from "react-native";
import { memo, useContext, useEffect, useState } from "react";
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from "react-native-linear-gradient";
import Text from "../../../screen/Common/CustomText";
import { getAccentOrange } from "../../../lib/graphics/utils";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { ORANGE_ONE } from "../../kelec-model/lib/colours";
import MainContext from "../../../lib/Contexts/MainContext";
import CarViewContext from "../../../lib/Contexts/CarViewContext";
import { getTemperatureLabel } from "../models/Temperature";
import { useHvacCardController } from "../controllers/useHvacCardController";
import { getTemperatureColour, showsDegreeUnit } from "./temperatureStyle";
import HvacSheet from "./HvacSheet";

/** Carte préchauffage de la page voiture ; animée quand la climatisation tourne. */
function HvacCard({ refresh }: { readonly refresh: () => Promise<void> }): React.JSX.Element {
    const colours = useSurfaceColours();
    const { isDarkMode } = colours;
    const { languageHandler } = useContext(MainContext);
    const { carModel, apiHandler } = useContext(CarViewContext);

    const controller = useHvacCardController(carModel.getVin(), refresh);
    const { status, temperature, remainingMinutes } = controller;

    // Animations "climatisation en cours" : icône qui tourne, dégradé qui balaie la carte
    const [iconRotation] = useState(() => new Animated.Value(0));
    const [progress] = useState(() => new Animated.Value(0));
    useEffect(() => {
        if (!status.isRunning) return;
        const rotation = Animated.loop(
            Animated.timing(iconRotation, {
                toValue: 360,
                duration: 2000,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true
            })
        );
        const sweep = Animated.loop(
            Animated.timing(progress, {
                toValue: 1,
                duration: 2000,
                useNativeDriver: true,
                easing: Easing.linear
            })
        );
        rotation.start();
        sweep.start();
        return () => {
            rotation.stop();
            sweep.stop();
            iconRotation.setValue(0);
            progress.setValue(0);
        };
    }, [status.isRunning, iconRotation, progress]);

    const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });
    const smallTemperatureColour = getTemperatureColour(temperature, isDarkMode, colours.secondaryText);
    const activeColour = isDarkMode ? ORANGE_ONE : getAccentOrange();
    const showActiveLabel = status.isRunning && remainingMinutes === null;

    return (
        <View>
            <HvacSheet
                visible={controller.isSheetOpen}
                onClose={controller.closeSheet}
                temperature={temperature}
                canDecrease={controller.canDecrease}
                canIncrease={controller.canIncrease}
                onDecrease={controller.decreaseTemperature}
                onIncrease={controller.increaseTemperature}
                showMinSocWarning={status.isBelowMinimumSoc(apiHandler.getBatteryLevel())}
                minimumSoc={status.minimumSoc}
                isLaunching={controller.isLaunching}
                onLaunch={controller.launchHvac}
                showStop={controller.showStop}
                isStopping={controller.isStopping}
                onStop={controller.stopHvac}
            />
            <TouchableOpacity
                testID="HVACCardButton"
                accessibilityRole="button"
                accessibilityHint={remainingMinutes !== null ? languageHandler.getTranslation("activePreHeat") : undefined}
                onPress={controller.openSheet}
            >
                <View style={[styles.HVACCard, { backgroundColor: colours.card }]} testID="HVACCard">
                    {status.isRunning && (
                        <View testID="hvacRunningOverlay" style={StyleSheet.absoluteFill}>
                            <Animated.View style={[styles.gradient, { transform: [{ scaleX: progress }], opacity }]}>
                                <LinearGradient
                                    colors={[colours.card, getAccentOrange(0.55), colours.card]}
                                    style={StyleSheet.absoluteFill}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                />
                            </Animated.View>
                        </View>
                    )}

                    <View style={styles.row}>
                        {status.isRunning ? (
                            <Animated.View
                                testID="animatedHvacIcon"
                                style={{
                                    transform: [{
                                        rotate: iconRotation.interpolate({
                                            inputRange: [0, 360],
                                            outputRange: ['0deg', '360deg']
                                        })
                                    }]
                                }}>
                                <Icon name="ac-unit" size={20} color={activeColour} />
                            </Animated.View>
                        ) : (
                            <Icon testID="hvacIcon" name="ac-unit" size={20} color={colours.text} />
                        )}
                        <View style={styles.details}>
                            <Text style={[styles.title, { color: colours.text }]}>
                                {languageHandler.getTranslation(showActiveLabel ? "activePreHeat" : "preHeat")}
                            </Text>
                            <View style={styles.readings}>
                                <Text style={[styles.reading, styles.temperature, { color: smallTemperatureColour }]}>
                                    {getTemperatureLabel(temperature)}
                                    {showsDegreeUnit(temperature) && <Text style={[styles.temperature, { color: smallTemperatureColour }]}>°C</Text>}
                                </Text>
                                {remainingMinutes !== null && (
                                    <View style={[styles.countdown, { backgroundColor: colours.surface }]}>
                                        <Icon name="timer" size={16} color={activeColour} style={styles.timerIcon} />
                                        <Text testID="hvacRemainingTime" style={[styles.reading, styles.time, { color: colours.text }]}>
                                            {`≈ ${remainingMinutes} min`}
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </View>
                        <Icon name="arrow-forward-ios" size={20} color={colours.text} />
                    </View>
                </View>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    HVACCard: {
        ...surfaces.card,
        padding: cardSpacing.inset,
        marginHorizontal: cardSpacing.inset,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    details: {
        flex: 1,
        gap: 4,
    },
    title: { fontSize: 18 },
    readings: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 10,
    },
    // Sur iOS, les chiffres de NouvelR sont centrés 1 pt sous le milieu de la ligne.
    reading: {
        includeFontPadding: false,
        transform: [{ translateY: Platform.OS === 'ios' ? -1 : 0 }],
    },
    temperature: { fontSize: 18 },
    timerIcon: {
        includeFontPadding: false,
        top: Platform.OS === 'ios' ? 0.5 : 0,
    },
    countdown: {
        ...surfaces.pill,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        gap: 5,
    },
    time: {
        fontSize: 15,
        fontVariant: ['tabular-nums'],
    },
    gradient: {
        height: '100%',
        width: '100%',
        transformOrigin: 'left center',
        position: 'absolute',
    },
});

export default memo(HvacCard);
