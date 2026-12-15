import { View, ActivityIndicator, StyleSheet } from "react-native";

/** Chargement centré, sans fond : on voit celui de l'écran qui l'affiche. */
function FullScreenLoading(): React.JSX.Element {
    return (
        <View testID="loadingView" style={styles.loadingSafeArea}>
            <ActivityIndicator size="large" />
        </View>
    );
}

const styles = StyleSheet.create({
    loadingSafeArea: {
        flex: 1,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
        gap: 15
    }
});

export default FullScreenLoading;
