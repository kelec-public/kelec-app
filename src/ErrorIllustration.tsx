import React from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

const RED = '#E5484D';
const ORANGE = '#F5A524';
const VIOLET = '#7C66DC';
const BLUE = '#3E7BFA';
const WHITE = '#FFFFFF';

type Illustration = 'unauthorizedCar' | 'serverError' | 'tooManyRequests' | 'privacyMode'
    | 'dataNotYetAvailable' | 'accountLocked' | 'invalidCredentials' | 'generic';

// Keys are the translation keys returned by getErrorMessage.
const illustrationByErrorKey: Record<string, Illustration> = {
    unauthorizedCarRequest: 'unauthorizedCar',
    impossibleToConnectToServer: 'serverError',
    tooManyRequests: 'tooManyRequests',
    privacyModeOn: 'privacyMode',
    dataNotYetAvailable: 'dataNotYetAvailable',
    accountLocked: 'accountLocked',
    invalidCredentials: 'invalidCredentials',
};

function Backdrop({ color }: { readonly color: string }) {
    return <>
        <Circle cx={80} cy={84} r={62} fill={color} fillOpacity={0.05} />
        <Path d="M24 116 H136" stroke={color} strokeOpacity={0.15} strokeWidth={2} />
    </>;
}

function Car({ color, dashed = false }: { readonly color: string; readonly dashed?: boolean }) {
    const dash = dashed ? '5 6' : undefined;
    return <>
        <G stroke={color} strokeWidth={3} strokeDasharray={dash}>
            <Path d="M40 104 H30 Q26 104 26 100 V90 Q26 83 33 81 L50 77 L62 63 Q66 58 72 58 H100 Q106 58 110 63 L122 77 L128 79 Q134 81 134 88 V100 Q134 104 130 104 H122" />
            <Path d="M64 104 H98" />
            <Circle cx={52} cy={104} r={9} />
            <Circle cx={110} cy={104} r={9} />
        </G>
        <Path d="M56 77 L66 66 Q68 64 71 64 H99 Q102 64 104 66 L114 77 Z M85 64 V77" stroke={color} strokeOpacity={0.45} strokeWidth={2.5} strokeDasharray={dash} />
    </>;
}

function Badge({ color, children }: { readonly color: string; readonly children: React.ReactNode }) {
    return <>
        <Circle cx={124} cy={44} r={15} fill={color} />
        <G stroke={WHITE} strokeWidth={2.4} fill="none">{children}</G>
    </>;
}

const lockGlyph = <>
    <Path d="M119.5 42 V39 A4.5 4.5 0 0 1 128.5 39 V42" />
    <Rect x={117} y={42} width={14} height={10} rx={2.5} fill={WHITE} stroke="none" />
</>;
const bangGlyph = <>
    <Path d="M124 36.5 V45.5" />
    <Circle cx={124} cy={51} r={1.4} fill={WHITE} stroke="none" />
</>;
const hourglassGlyph = <Path d="M118.5 35 H129.5 M118.5 53 H129.5 M121 35 C121 41 127 41 127 44 C127 47 121 47 121 53 M127 35 C127 41 121 41 121 44 C121 47 127 47 127 53" />;
const eyeOffGlyph = <>
    <Path d="M115.5 44 Q124 35.5 132.5 44 Q124 52.5 115.5 44 Z" />
    <Circle cx={124} cy={44} r={2.4} />
    <Path d="M117 37 L131 51" />
</>;
const dotsGlyph = <>
    <Circle cx={118.5} cy={44} r={1.9} fill={WHITE} stroke="none" />
    <Circle cx={124} cy={44} r={1.9} fill={WHITE} stroke="none" />
    <Circle cx={129.5} cy={44} r={1.9} fill={WHITE} stroke="none" />
</>;
const crossGlyph = <Path d="M119.5 39.5 L128.5 48.5 M128.5 39.5 L119.5 48.5" />;

// Pastille de chaque illustration : couleur et pictogramme.
const badgeByIllustration: Record<Illustration, { color: string; glyph: React.ReactNode }> = {
    unauthorizedCar: { color: RED, glyph: lockGlyph },
    serverError: { color: RED, glyph: bangGlyph },
    tooManyRequests: { color: ORANGE, glyph: hourglassGlyph },
    privacyMode: { color: VIOLET, glyph: eyeOffGlyph },
    dataNotYetAvailable: { color: BLUE, glyph: dotsGlyph },
    accountLocked: { color: RED, glyph: lockGlyph },
    invalidCredentials: { color: RED, glyph: crossGlyph },
    generic: { color: ORANGE, glyph: bangGlyph },
};

const illustrationFor = (errorKey: string): Illustration => illustrationByErrorKey[errorKey] ?? 'generic';

function renderSubject(illustration: Illustration, color: string): React.ReactNode {
    switch (illustration) {
        case 'dataNotYetAvailable':
            return <Car color={color} dashed />;
        case 'serverError':
            return <>
                <Path d="M54 104 Q36 104 36 88 Q36 73 52 72 Q56 54 76 54 Q94 54 100 70 Q122 68 124 87 Q124 104 106 104 Z" stroke={color} strokeWidth={3} />
                <Path d="M56 87 H68 L73 79 L80 95 L85 87 H104" stroke={color} strokeOpacity={0.45} strokeWidth={2.5} />
            </>;
        case 'accountLocked':
            return <G stroke={color} strokeWidth={3}>
                <Circle cx={80} cy={68} r={13} />
                <Path d="M52 110 Q52 88 80 88 Q108 88 108 110" />
            </G>;
        case 'invalidCredentials':
            return <>
                <G stroke={color} strokeWidth={3}>
                    <Circle cx={56} cy={88} r={15} />
                    <Path d="M71 88 H112 V98 M100 88 V96" />
                </G>
                <Circle cx={56} cy={88} r={4.5} stroke={color} strokeOpacity={0.45} strokeWidth={2.5} />
            </>;
        default:
            return <Car color={color} />;
    }
}

interface ErrorIllustrationProps {
    /** Translation key returned by getErrorMessage. */
    readonly errorKey: string;
    /** Line color, usually the theme text color. */
    readonly color: string;
    readonly size?: number;
}

function ErrorIllustration({ errorKey, color, size = 150 }: ErrorIllustrationProps): React.JSX.Element {
    const illustration = illustrationFor(errorKey);
    const badge = badgeByIllustration[illustration];
    return <Svg testID="errorIllustration" width={size} height={size} viewBox="0 0 160 160" fill="none"
        strokeLinecap="round" strokeLinejoin="round">
        <Backdrop color={color} />
        {renderSubject(illustration, color)}
        <Badge color={badge.color}>{badge.glyph}</Badge>
    </Svg>;
}

interface ErrorBadgeProps {
    /** Translation key returned by getErrorMessage. */
    readonly errorKey: string;
    readonly size?: number;
}

/** La pastille seule (couleur + pictogramme) de l'illustration de cette erreur. */
function ErrorBadge({ errorKey, size = 30 }: ErrorBadgeProps): React.JSX.Element {
    const badge = badgeByIllustration[illustrationFor(errorKey)];
    return <Svg testID="errorBadge" width={size} height={size} viewBox="109 29 30 30" fill="none"
        strokeLinecap="round" strokeLinejoin="round">
        <Badge color={badge.color}>{badge.glyph}</Badge>
    </Svg>;
}

export default ErrorIllustration;
export { ErrorBadge };
