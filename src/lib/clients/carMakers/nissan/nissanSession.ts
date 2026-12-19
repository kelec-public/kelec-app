import { clearNativeCryptedData, getNativeCryptedData, setNativeCryptedData } from '../../../storage/sharedPlatformsData';
import { CarMakerClientErrors } from '../carMakerClient';
import { loginWithOneId } from './nissanOneId';

export const NISSAN_BFF_URL = 'https://nci-bff-web-prod.apps.eu2.kamereon.io/bff-web';

const KAMEREON_SCOPE = 'openid profile vehicles';
const DEFAULT_TOKEN_LIFETIME_SECONDS = 3600;
/** A token this close to its expiry is renewed, so that a request in flight doesn't outlive it. */
const EXPIRY_MARGIN_MS = 60_000;

type StoredTokens = {
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
};

type KamereonTokenResponse = {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
};

export type NissanTokenResult =
    | { status: 'ok'; accessToken: string }
    | { status: 'error'; error: CarMakerClientErrors };

const storageKey = (email: string): string => `nissanTokens_${email}`;

const kamereonHeaders = (authorization: string) => ({
    Authorization: authorization,
    'Content-Type': 'application/vnd.api+json',
    Accept: 'application/json',
});

async function readTokens(email: string): Promise<StoredTokens | null> {
    try {
        const stored = await getNativeCryptedData(storageKey(email));
        return stored ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
}

async function requestTokens(path: string, authorization: string, body?: object): Promise<StoredTokens | null> {
    const response = await fetch(`${NISSAN_BFF_URL}${path}?platform=Android`, {
        method: 'POST',
        headers: kamereonHeaders(authorization),
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data: KamereonTokenResponse = await response.json();
    if (typeof data?.access_token !== 'string' || data.access_token === '') return null;

    const lifetime = data.expires_in && data.expires_in > 0 ? data.expires_in : DEFAULT_TOKEN_LIFETIME_SECONDS;
    return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: Date.now() + lifetime * 1000,
    };
}

async function refreshTokens(refreshToken: string): Promise<StoredTokens | null> {
    try {
        return await requestTokens('/v1/oauth2/refresh-token', refreshToken, { scope: KAMEREON_SCOPE });
    } catch {
        return null;
    }
}

async function signIn(email: string, password: string): Promise<StoredTokens | CarMakerClientErrors> {
    const login = await loginWithOneId(email, password);
    if (login.status === 'error') return login.error;
    try {
        return await requestTokens('/v1/oauth2/access_token', login.idToken) ?? CarMakerClientErrors.SERVER_ERROR;
    } catch {
        return CarMakerClientErrors.SERVER_ERROR;
    }
}

/** The car page starts several requests at once: they must share one sign-in instead of each starting their own. */
const pending = new Map<string, Promise<NissanTokenResult>>();

async function obtainAccessToken(email: string, password: string, forceRenewal: boolean): Promise<NissanTokenResult> {
    const stored = await readTokens(email);
    if (!forceRenewal && stored !== null && stored.expiresAt - EXPIRY_MARGIN_MS > Date.now()) {
        return { status: 'ok', accessToken: stored.accessToken };
    }

    let tokens: StoredTokens | CarMakerClientErrors | null = stored?.refreshToken ? await refreshTokens(stored.refreshToken) : null;
    tokens ??= await signIn(email, password);
    if (typeof tokens === 'string') return { status: 'error', error: tokens };

    // Some refresh responses carry no new refresh token: the previous one stays valid.
    tokens.refreshToken ??= stored?.refreshToken;
    await setNativeCryptedData(storageKey(email), JSON.stringify(tokens));
    return { status: 'ok', accessToken: tokens.accessToken };
}

export const NissanSession = {
    /**
     * Kamereon access token for the account: the stored one while it's valid, otherwise a refreshed one,
     * otherwise a new sign-in. `forceRenewal` skips the stored token, for when the API rejects it. Never rejects.
     */
    getAccessToken(email: string, password: string, forceRenewal = false): Promise<NissanTokenResult> {
        const key = `${email}|${forceRenewal}`;
        let request = pending.get(key);
        if (request === undefined) {
            request = obtainAccessToken(email, password, forceRenewal)
                .catch((): NissanTokenResult => ({ status: 'error', error: CarMakerClientErrors.SERVER_ERROR }))
                .finally(() => pending.delete(key));
            pending.set(key, request);
        }
        return request;
    },

    async clear(email: string): Promise<void> {
        await clearNativeCryptedData(storageKey(email));
    },
};
