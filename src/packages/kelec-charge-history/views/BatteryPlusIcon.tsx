import Svg, { Path } from "react-native-svg";

type Props = {
    readonly color: string;
    /** Hauteur (la largeur suit). Par défaut 10. */
    readonly size?: number;
}

/** Batterie avec un « + » (Material Symbols `battery_plus`), pourcentage ajouté (filtre et cartes des charges). Tracé exporté du Figma. */
function BatteryPlusIcon({ color, size = 10 }: Props): React.JSX.Element {
    return (
        <Svg width={size * 0.7} height={size} viewBox="0 0 7 10" fill="none">
            <Path
                d="M4.5 10V8.5H3V7.5H4.5V6H5.5V7.5H7V8.5H5.5V10H4.5ZM0.5 10C0.358333 10 0.239583 9.95208 0.14375 9.85625C0.0479167 9.76042 0 9.64167 0 9.5V1.5C0 1.35833 0.0479167 1.23958 0.14375 1.14375C0.239583 1.04792 0.358333 1 0.5 1H1.5V0H3.5V1H4.5C4.64167 1 4.76042 1.04792 4.85625 1.14375C4.95208 1.23958 5 1.35833 5 1.5V5C4.825 5 4.65417 5.01458 4.4875 5.04375C4.32083 5.07292 4.15833 5.11667 4 5.175V2H1V9H2.175C2.24167 9.19167 2.32292 9.37083 2.41875 9.5375C2.51458 9.70417 2.62917 9.85833 2.7625 10H0.5Z"
                fill={color}
            />
        </Svg>
    );
}

export default BatteryPlusIcon;
