import { useState } from "react";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAvoidingView, LayoutChangeEvent, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from '@react-navigation/native';
import Text from "../../../screen/Common/CustomText";
import Button from "./Button";
import GlassButton from "./GlassButton";
import { cardSpacing, surfaces, useSurfaceColours } from "./surfaces";
import { BLACK_COLOUR, WHITE_COLOUR } from "../lib/colours";
import { subTitle, textBody, title1 } from "./Titles";
import { spacerL, spacerM, spacerS, spacerXXL } from "./Spacers";
import { CommonStyles } from "./Styles";

type Props = {
    variant?: 'plain' | 'surface';
    testID?: string;
    /** Textes déjà traduits. */
    title: string;
    subtitle?: string;
    helpText?: string;
    children: React.ReactNode;
    /** Affiche une croix en haut à droite. */
    onDismiss?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    nextLabel?: string;
    isLightLoading?: boolean;
    disableNext?: boolean;
    nextButtonTestID?: string;
    safeAreaEdges?: Edge[];
};

/**
 * Écran d'étape (ajout de voiture, TFA, modèle de la voiture…) : titre, sous-titre, aide,
 * contenu défilant et boutons précédent / suivant fixés en bas.
 */
const StepLayout = ({ children, ...props }: Props) => {
    const colours = useSurfaceColours();
    const { isDarkMode } = colours;
    const surface = props.variant === 'surface';
    const backgroundColor = surface ? colours.background : WHITE_COLOUR(isDarkMode);
    const theme = useTheme();

    const { testID, title, subtitle, helpText, onDismiss, onNext, onPrevious, nextLabel, isLightLoading, disableNext, nextButtonTestID, safeAreaEdges } = props;

    const hasButtons = !!onNext || !!onPrevious;
    const [buttonContainerHeight, setButtonContainerHeight] = useState(0);

    const handleButtonContainerLayout = (event: LayoutChangeEvent) => {
        setButtonContainerHeight(event.nativeEvent.layout.height);
    };

    return (
        <SafeAreaView
            edges={safeAreaEdges}
            style={[CommonStyles.container, { backgroundColor }]}
            testID={testID}
        >
            <KeyboardAvoidingView
                style={CommonStyles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View style={CommonStyles.container}>
                    <View style={[CommonStyles.container, CommonStyles.subView, surface ? styles.content : CommonStyles.containerView]}>
                        {/* en haut : titre, fermeture, sous-titre */}
                        <View style={surface && styles.header}>
                            <View style={styles.topPart}>
                                <Text style={[title1, surface && [styles.title, { color: colours.text }]]}>{title}</Text>
                                {onDismiss && (
                                    <GlassButton
                                        testID="addBackButton"
                                        icon="close"
                                        iconSize={spacerXXL}
                                        onPress={onDismiss}
                                        glassStyle={styles.glassCloseButton}
                                        fallbackIconColour={BLACK_COLOUR(isDarkMode)}
                                    />
                                )}
                            </View>
                            {subtitle && (
                                <Text style={surface ? [surfaces.sectionTitle, { color: colours.text }] : subTitle} testID={testID ? `${testID}Subtitle` : undefined}>
                                    {subtitle}
                                </Text>
                            )}
                        </View>
                        {helpText && <Text style={[textBody, surface && { color: colours.secondaryText }]}>{helpText}</Text>}

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={[styles.scroll, {
                                paddingBottom: hasButtons ? buttonContainerHeight : spacerM,
                            }]}
                        >
                            {children}
                        </ScrollView>
                    </View>
                    {/* en bas : précédent / suivant */}
                    <View onLayout={handleButtonContainerLayout} style={[styles.bottom, surface && { backgroundColor }]}>
                        <View style={[styles.buttons, surface && styles.content]}>
                            {onPrevious && (
                                <View>
                                    <Button
                                        testID={'previousButton'}
                                        buttonStyle={surface ? { ...theme.buttons.neutral, radius: surfaces.pill.borderRadius } : theme.buttons.neutral}
                                        icon="arrow-back"
                                        onPress={onPrevious}
                                        fillHeight
                                    />
                                </View>
                            )}
                            {onNext && (
                                <View style={CommonStyles.container}>
                                    <Button
                                        testID={nextButtonTestID ?? "nextStepButton"}
                                        buttonStyle={surface ? { ...theme.buttons.primary, radius: surfaces.pill.borderRadius } : undefined}
                                        text={nextLabel}
                                        onPress={onNext}
                                        disabled={disableNext}
                                        isLoading={isLightLoading}
                                        fillHeight
                                    />
                                </View>
                            )}
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    scroll: { flexGrow: 1 },
    content: { paddingHorizontal: cardSpacing.inset },
    header: { gap: spacerS, paddingTop: spacerM },
    title: { flexShrink: 1 },
    glassCloseButton: {
        padding: 6,
        ...surfaces.pill,
    },
    topPart: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    bottom: {
        position: 'absolute',
        bottom: 0,
        flex: 1,
        width: '100%',
    },
    buttons: {
        gap: spacerS,
        flexDirection: 'row',
        paddingVertical: spacerL,
        alignItems: 'stretch',
        paddingHorizontal: spacerL,
    },
});

export default StepLayout;
