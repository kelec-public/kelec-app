import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from '../../../screen/Common/CustomText';
import { ErrorBadge } from '../../../ErrorIllustration';

type Props = {
    /** Clé de traduction de l'erreur (getErrorMessage), pour choisir la pastille. */
    errorKey: string;
    message: string;
    onDismiss: () => void;
};

/**
 * Erreur de rafraîchissement alors que la page affiche déjà des données (cache ou fetch précédent).
 * Propre à la page d'une voiture : il reste affiché jusqu'au prochain fetch réussi ou jusqu'à sa fermeture.
 */
function SoftErrorBanner({ errorKey, message, onDismiss }: Readonly<Props>): React.JSX.Element {
    const { colors } = useTheme();
    const appear = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(appear, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    }, [appear]);

    return (
        <Animated.View
            testID="softErrorBanner"
            style={[
                styles.banner,
                { backgroundColor: colors.card, borderColor: colors.border },
                {
                    opacity: appear,
                    transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
                },
            ]}
        >
            <ErrorBadge errorKey={errorKey} size={32} />
            <Text testID="softErrorMessage" style={styles.message}>{message}</Text>
            <TouchableOpacity testID="softErrorDismiss" onPress={onDismiss} hitSlop={12} style={styles.close}>
                <Icon name="close" size={18} color={colors.text} style={styles.closeIcon} />
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginHorizontal: 15,
        marginBottom: 15,
        paddingVertical: 12,
        paddingLeft: 12,
        paddingRight: 8,
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
    },
    message: {
        flex: 1,
        fontSize: 14,
        lineHeight: 19,
    },
    close: {
        padding: 4,
    },
    closeIcon: {
        opacity: 0.5,
    },
});

export default SoftErrorBanner;
