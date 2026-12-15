import { NEUTRAL_200, NEUTRAL_300, NEUTRAL_400, NEUTRAL_50, RED_COLOUR } from "../../kelec-model/lib/colours";
import { useSurfaceColours } from "../../kelec-model/view/surfaces";

export const useHistoryColours = () => {
    const colours = useSurfaceColours();
    const { isDarkMode } = colours;
    return {
        ...colours,
        placeholder: isDarkMode ? NEUTRAL_300 : NEUTRAL_200,
        track: colours.separator,
        grid: isDarkMode ? NEUTRAL_400 : NEUTRAL_50,
        today: RED_COLOUR,
    };
};
