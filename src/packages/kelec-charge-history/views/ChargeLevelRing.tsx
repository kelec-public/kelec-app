import Svg, { Circle } from "react-native-svg";
import { useTheme } from '@react-navigation/native';
import { useHistoryColours } from "./historyColours";

type Props = {
    /** Niveaux de batterie (%) au début et à la fin de la charge. */
    readonly startLevel: number;
    readonly endLevel: number;
    readonly isV2G: boolean;
    readonly size?: number;
}

const STROKE_RATIO = 0.1286; // Figma : anneau de 9,64 pour 75 de diamètre

const clamp = (level: number): number => Math.min(100, Math.max(0, level));

/**
 * Anneau de niveau d'une charge, à partir de midi dans le sens horaire :
 * en bleu le niveau le plus bas, puis l'écart entre début et fin, et le reste en gris.
 * Couleurs du Figma, dans le thème : `chargeStart`, `chargeAdded`, `chargeV2G`.
 */
function ChargeLevelRing({ startLevel, endLevel, isV2G, size = 75 }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const theme = useTheme();
    const strokeWidth = size * STROKE_RATIO;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const center = size / 2;

    const low = clamp(Math.min(startLevel, endLevel));
    const high = clamp(Math.max(startLevel, endLevel));

    // un arc de `from` à `to` (en %) : trait de la longueur de l'arc, décalé jusqu'à son début
    const arc = (from: number, to: number) => ({
        strokeDasharray: `${(circumference * (to - from)) / 100} ${circumference}`,
        strokeDashoffset: -(circumference * from) / 100,
    });

    const commonProps = {
        cx: center,
        cy: center,
        r: radius,
        strokeWidth,
        fill: "none",
    };

    return (
        <Svg width={size} height={size} testID="chargeLevelRing">
            <Circle {...commonProps} stroke={colours.track} />
            {/* les arcs partent de midi : rotation de -90° autour du centre */}
            {high > low && (
                <Circle
                    testID="chargingBar"
                    {...commonProps}
                    {...arc(low, high)}
                    stroke={isV2G ? theme.colors.chargeV2G : theme.colors.chargeAdded}
                    transform={`rotate(-90 ${center} ${center})`}
                />
            )}
            {low > 0 && (
                <Circle
                    testID="chargingStartBar"
                    {...commonProps}
                    {...arc(0, low)}
                    stroke={theme.colors.chargeStart}
                    transform={`rotate(-90 ${center} ${center})`}
                />
            )}
        </Svg>
    );
}

export default ChargeLevelRing;
