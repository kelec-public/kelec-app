import { memo, useEffect, useState } from "react";
import { AccessibilityInfo, useAppState, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSurfaceColours } from "../../kelec-model/view/surfaces";
import { Weather } from "../models/Weather";
import { WeatherScene, weatherScene } from "../models/weatherScene";
import WeatherSky from "./WeatherSky";

const falling = { animationIterationCount: 'infinite', animationTimingFunction: 'linear' } as const;

// Positions stables d'un rendu à l'autre, sans aligner les gouttes ni synchroniser leur chute.
const particles = Array.from({ length: 60 }, (_, i) => ({
    id: `particle-${i}`,
    x: (i * 0.618034) % 1,
    phase: ((i + 1) * 0.414214) % 1,
    depth: (i * 0.732051) % 1,
}));

const particleCount = { light: 20, medium: 36, heavy: 60 };

function particleColour(rain: boolean, isDarkMode: boolean): string {
    if (isDarkMode) return '#E1F4FF';
    return rain ? '#3A709E' : '#B3CDE3';
}

function Precipitation({ precipitation, intensity }: Readonly<WeatherScene>) {
    const { isDarkMode } = useSurfaceColours();
    const { height } = useWindowDimensions();
    const distance = Math.min(height * 0.65, 510);
    const count = particleCount[intensity ?? 'medium'];
    const wind = intensity === 'heavy' ? 60 : 26;

    const angle = `${Math.atan(wind / distance) * 180 / Math.PI}deg`;

    return (
        <View pointerEvents="none" style={styles.precipitation} testID="weatherPrecipitation">
            {particles.slice(0, count).map(({ id, x, phase, depth }, i) => {
                const snow = precipitation === 'snow' || (precipitation === 'sleet' && i % 2 === 0);
                const rain = !snow && precipitation !== 'ice';
                const width = rain ? 0.7 + depth * 0.8 : 2 + depth * 3;
                const length = rain ? 10 + depth * 15 : width;
                const duration = (snow ? 5800 : 930) * (1 - depth * 0.46);
                const opacity = (rain ? 0.18 : 0.4) + depth * 0.3;
                const backgroundColor = particleColour(rain, isDarkMode);
                const rotation = rain ? angle : '0deg';
                const position = (progress: number, drift = 0) => ({
                    transform: [
                        { translateX: (x - progress) * wind + drift },
                        { translateY: progress * distance - length },
                        { rotate: rotation },
                    ],
                });
                return (
                    <Animated.View key={id} style={[styles.drop, falling, {
                        left: `${100 * x}%`,
                        width, height: length,
                        backgroundColor,
                        animationDuration: duration,
                        animationDelay: -phase * duration,
                        animationName: {
                            from: { ...position(0), opacity },
                            '25%': position(0.25, snow ? 13 : 0),
                            '45%': { opacity: opacity * 0.8 },
                            '70%': position(0.7, snow ? -8 : 0),
                            to: { ...position(1), opacity: 0 },
                        },
                    }]} />
                );
            })}
        </View>
    );
}

// Le ciel reste derrière le contenu. Seules les précipitations passent devant le défilement.
function WeatherAnimation({ weather }: Readonly<{ weather: Weather }>) {
    const appState = useAppState();
    const [reduced, setReduced] = useState(true);
    useEffect(() => {
        let current = true;
        AccessibilityInfo.isReduceMotionEnabled().then(value => {
            if (current) setReduced(value);
        }).catch(() => {});
        const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
            current = false;
            setReduced(value);
        });
        return () => {
            current = false;
            motion.remove();
        };
    }, []);

    const scene = weatherScene(weather);
    if (appState !== 'active' || reduced || !scene) return null;
    return (
        <>
            <WeatherSky {...scene} />
            {scene.precipitation && <Precipitation {...scene} />}
        </>
    );
}

const styles = StyleSheet.create({
    precipitation: { ...StyleSheet.absoluteFill, overflow: 'hidden', zIndex: 1 },
    drop: { position: 'absolute', top: 0, borderRadius: 4 },
});

export default memo(WeatherAnimation);
