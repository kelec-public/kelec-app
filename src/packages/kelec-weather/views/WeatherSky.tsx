import { StyleSheet, View } from "react-native";
import Animated, { css } from "react-native-reanimated";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { useSurfaceColours } from "../../kelec-model/view/surfaces";
import { WeatherScene } from "../models/weatherScene";

// Les deux palettes se fondent dans le fond de la page sous la voiture.
const skyColours = {
    sun: ['#9CD6FB', '#174061'],
    stars: ['#97AEDE', '#1C2960'],
    clouds: ['#ADC4DC', '#314969'],
    fog: ['#CDD7DC', '#425261'],
    dust: ['#EDCBA0', '#644830'],
    storm: ['#8899BC', '#27274E'],
};

const loop = { animationIterationCount: 'infinite', animationDirection: 'alternate' } as const;

function Sun({ dark }: Readonly<{ dark: boolean }>) {
    return (
        <Animated.View style={[styles.sun, animations.sun]}>
            <Svg viewBox="-24 0 448 240" preserveAspectRatio="none">
                <Defs>
                    <RadialGradient id="sun">
                        <Stop offset="0" stopColor="#FFFDE3" />
                        <Stop offset="0.35" stopColor="#FFD979" stopOpacity={0.65} />
                        <Stop offset="1" stopColor="#FFCF62" stopOpacity={0} />
                    </RadialGradient>
                    <RadialGradient id="light" gradientUnits="userSpaceOnUse" cx={316} cy={-22} r={196}>
                        <Stop offset="0" stopColor="#FFF8D6" stopOpacity={dark ? 0.32 : 0.68} />
                        <Stop offset="1" stopColor="#FFF8D6" stopOpacity={0} />
                    </RadialGradient>
                </Defs>
                <Circle cx={316} cy={-22} r={165} fill="url(#sun)" />
                <Path fill="url(#light)" d="M316 -22L4 174L72 174Z M316 -22L116 210L135 210Z M316 -22L200 194L266 194Z M316 -22L358 190L378 190Z" />
            </Svg>
        </Animated.View>
    );
}

function Stars({ dark }: Readonly<{ dark: boolean }>) {
    return (
        <Animated.View style={[StyleSheet.absoluteFill, animations.stars]}>
            <Svg viewBox="0 0 400 240" preserveAspectRatio="none" fill={dark ? '#FFF' : '#F6FBFF'}>
                {Array.from({ length: 42 }, (_, i) => (
                    <Circle key={i} cx={(i * 137) % 400} cy={(i * i * 19) % 149} r={0.6 + (i % 4) * 0.3} />
                ))}
                <Path d="M272 32Q273 39 278 39Q273 40 272 47Q271 40 266 39Q271 39 272 32 M72 16L73 20L77 21L73 22L72 26L71 22L67 21L71 20Z" />
            </Svg>
        </Animated.View>
    );
}

function Clouds({ mist, dark }: Readonly<{ mist: boolean; dark: boolean }>) {
    return (
        <Animated.View style={[styles.clouds, animations.clouds, mist && animations.mist]}>
            <Svg viewBox="0 0 560 240" preserveAspectRatio="none">
                <Defs>
                    <RadialGradient id="vapour">
                        <Stop offset="0" stopColor="#F4FAFF" stopOpacity={dark ? 0.33 : 0.8} />
                        <Stop offset="1" stopColor="#F4FAFF" stopOpacity={0} />
                    </RadialGradient>
                </Defs>
                <G fill="url(#vapour)">
                    <Ellipse cx={92} cy={20} rx={174} ry={mist ? 16 : 66} />
                    <Ellipse cx={247} cy={45} rx={148} ry={mist ? 14 : 50} />
                    <Ellipse cx={460} cy={4} rx={145} ry={mist ? 12 : 96} />
                    <Ellipse cx={369} cy={89} rx={182} ry={mist ? 20 : 54} />
                    <Ellipse cx={75} cy={131} rx={169} ry={mist ? 21 : 61} />
                </G>
            </Svg>
        </Animated.View>
    );
}

function Lightning() {
    return (
        <Animated.View testID="weatherLightning" style={[StyleSheet.absoluteFill, animations.lightning]}>
            <Svg viewBox="0 0 400 240" preserveAspectRatio="none">
                <Defs>
                    <RadialGradient id="flash">
                        <Stop offset="0" stopColor="#E1E3FF" stopOpacity={0.7} />
                        <Stop offset="1" stopColor="#B6C5FF" stopOpacity={0} />
                    </RadialGradient>
                </Defs>
                <Circle cx={286} cy={34} r={119} fill="url(#flash)" />
                <G stroke="#F7FCFF" fill="none" strokeLinejoin="round">
                    <Path strokeWidth={1.8} d="M325 -4L301 19L305 25L277 49L285 50L266 74L270 77L244 115" />
                    <Path strokeWidth={0.8} d="M301 19L279 23L269 34L255 37 M274 64L298 68L314 86L329 89" />
                </G>
            </Svg>
        </Animated.View>
    );
}

export default function WeatherSky({ sky, partlyCloudy }: Readonly<WeatherScene>) {
    const { isDarkMode } = useSurfaceColours();
    const colour = skyColours[sky][isDarkMode ? 1 : 0];
    const mist = sky === 'fog' || sky === 'dust';
    return (
        <View pointerEvents="none" style={styles.sky} testID="weatherSky">
            <Svg viewBox="0 0 400 240" preserveAspectRatio="none">
                <Defs>
                    <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={colour} stopOpacity={0.85} />
                        <Stop offset="1" stopColor={colour} stopOpacity={0} />
                    </LinearGradient>
                </Defs>
                <Rect width={400} height={240} fill="url(#sky)" />
            </Svg>
            {sky === 'sun' && <Sun dark={isDarkMode} />}
            {sky === 'stars' && <Stars dark={isDarkMode} />}
            {(mist || partlyCloudy || sky === 'clouds' || sky === 'storm') && <Clouds mist={mist} dark={isDarkMode} />}
            {sky === 'storm' && <Lightning />}
        </View>
    );
}

const animations = css.create({
    sun: {
        ...loop,
        animationDuration: 6800,
        animationName: {
            from: { opacity: 0.62, transform: [{ translateX: -16 }] },
            to: { opacity: 1, transform: [{ translateX: 12 }] },
        },
    },
    stars: {
        ...loop,
        animationDuration: 3100,
        animationName: { from: { opacity: 0.35 }, to: { opacity: 0.9 } },
    },
    clouds: {
        ...loop,
        animationDuration: 16000,
        animationName: {
            from: { transform: [{ translateX: -60 }], opacity: 0.4 },
            to: { transform: [{ translateX: 60 }], opacity: 0.85 },
        },
    },
    lightning: {
        opacity: 0,
        animationDuration: 11300,
        animationIterationCount: 'infinite',
        animationName: {
            '0%': { opacity: 0 }, '12%': { opacity: 0 }, '13%': { opacity: 0.95 }, '18%': { opacity: 0 },
            '71%': { opacity: 0 }, '72%': { opacity: 0.75 }, '76%': { opacity: 0 }, '100%': { opacity: 0 },
        },
    },
    mist: { animationDuration: 8500 },
});

const styles = StyleSheet.create({
    sky: { position: 'absolute', top: 0, left: 0, right: 0, height: 240, overflow: 'hidden' },
    // Débordent de l'écran : leur déplacement ne doit jamais découvrir un bord.
    sun: { ...StyleSheet.absoluteFill, left: -24, right: -24 },
    clouds: { ...StyleSheet.absoluteFill, left: -80, right: -80 },
});
