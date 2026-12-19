import Config from 'react-native-config';
import { CarMakerClientErrors } from '../carMakerClient';
import getNativeRNSharedWidget from '../../../../specs/NativeRNSharedWidget';

export const ONE_ID_BASE_URL = 'https://login.mynissan-account.com';
export const ONE_ID_REDIRECT_URI = 'com://wso2.service.nci';
export const ONE_ID_SCOPE = 'openid name profile email offline_access';

/**
 * Public OAuth client ID of the NissanConnect Services app. The app keeps it in a native library that
 * isn't part of the base APK, so this value comes from the open-source evcc project. A PKCE client has no secret.
 */
const DEFAULT_ONE_ID_CLIENT_ID = 'ZM3WK7ax1OtQKYQ8Qqzcv5VgiA8a';
export const oneIdClientId = (): string => Config.NISSAN_ONEID_CLIENT_ID ?? DEFAULT_ONE_ID_CLIENT_ID;

export type OneIdLoginResult =
    | { status: 'ok'; idToken: string }
    | { status: 'error'; error: CarMakerClientErrors };

export type LoginForm = {
    action: string;
    inputs: Record<string, string>;
};

const HTML_HEADERS = { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' };

const decodeHtml = (value: string): string => value
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const attribute = (tag: string, name: string): string | undefined => {
    // OneID writes `name="code"value="…"` without a space between the attributes.
    const match = new RegExp(`[\\s"']${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
    if (match === null) return undefined;
    return decodeHtml(match[1] ?? match[2] ?? match[3] ?? '');
};

const formInputs = (formHtml: string): Record<string, string> => {
    const inputs: Record<string, string> = {};
    for (const tag of formHtml.match(/<input\b[^>]*>/gi) ?? []) {
        const name = attribute(tag, 'name');
        if (name !== undefined) inputs[name] = attribute(tag, 'value') ?? '';
    }
    return inputs;
};

/** The sign-in form of the OneID page: the first form that has both a session key and a password field. */
export function parseLoginForm(html: string): LoginForm | null {
    for (const formHtml of html.match(/<form\b[\s\S]*?<\/form>/gi) ?? []) {
        const inputs = formInputs(formHtml);
        const action = attribute(/<form\b[^>]*>/i.exec(formHtml)?.[0] ?? '', 'action');
        if ('sessionDataKey' in inputs && 'password' in inputs && action !== undefined) {
            return { action, inputs };
        }
    }
    return null;
}

/** Resolves a form action against the page URL. React Native's `URL` doesn't resolve relative paths. */
export function resolveUrl(action: string, pageUrl: string): string {
    if (/^https?:\/\//i.test(action)) return action;
    const origin = /^https?:\/\/[^/?#]+/i.exec(pageUrl)?.[0] ?? ONE_ID_BASE_URL;
    if (action.startsWith('/')) return origin + action;

    const pagePath = pageUrl.slice(origin.length).split(/[?#]/)[0];
    const segments = pagePath.split('/').slice(0, -1);
    for (const part of action.split('/')) {
        if (part === '..') {
            if (segments.length > 1) segments.pop();
        } else if (part !== '.') {
            segments.push(part);
        }
    }
    return origin + segments.join('/');
}

const queryParameter = (url: string, name: string): string | undefined => {
    const query = url.split('#')[0].split('?')[1] ?? '';
    for (const pair of query.split('&')) {
        const [key, value = ''] = pair.split('=');
        if (decodeURIComponent(key) === name) return decodeURIComponent(value.replace(/\+/g, ' '));
    }
    return undefined;
};

/**
 * Authorisation code from the response to the credentials POST. The server answers in one of two ways:
 * - with `response_mode=form_post`, a page whose form carries the code as a hidden input ;
 * - a redirect to the app's custom scheme, which Android's HTTP stack returns as-is instead of following.
 */
export function extractAuthorizationCode(body: string, responseUrl: string, locationHeader: string | null): string | null {
    for (const url of [locationHeader, responseUrl]) {
        if (url?.startsWith(ONE_ID_REDIRECT_URI)) {
            const code = queryParameter(url, 'code');
            if (code) return code;
        }
    }
    for (const formHtml of body.match(/<form\b[\s\S]*?<\/form>/gi) ?? []) {
        const inputs = formInputs(formHtml);
        if (inputs.code && !('password' in inputs)) return inputs.code;
    }
    return null;
}

const PKCE_VERIFIER_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function createCodeVerifier(random: () => number = Math.random): string {
    let verifier = '';
    for (let i = 0; i < 64; i++) {
        verifier += PKCE_VERIFIER_ALPHABET[Math.floor(random() * PKCE_VERIFIER_ALPHABET.length)];
    }
    return verifier;
}

export function codeChallenge(verifier: string): string {
    const native = getNativeRNSharedWidget();
    if (native === null) throw new Error('RNSharedWidget is unavailable');
    return native.sha256Base64Url(verifier);
}

export function buildAuthorizeUrl(challenge: string): string {
    const params: Record<string, string> = {
        response_type: 'code',
        redirect_uri: ONE_ID_REDIRECT_URI,
        client_id: oneIdClientId(),
        state: 'request_0',
        scope: ONE_ID_SCOPE,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        // React Native's fetch can't stop at a redirect to a custom scheme on iOS: ask for the code in a page instead.
        response_mode: 'form_post',
        // The HTTP stack keeps cookies between calls: without this, a second account would reuse the first one's session.
        prompt: 'login',
        locale: 'en_GB',
        brand: 'Nissan',
        client: 'mynissanapp',
    };
    return `${ONE_ID_BASE_URL}/oauth2/authorize?${new URLSearchParams(params).toString()}`;
}

const formBody = (fields: Record<string, string>): string => new URLSearchParams(fields).toString();

async function exchangeCode(code: string, verifier: string): Promise<string | null> {
    const response = await fetch(`${ONE_ID_BASE_URL}/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: formBody({
            grant_type: 'authorization_code',
            client_id: oneIdClientId(),
            code,
            redirect_uri: ONE_ID_REDIRECT_URI,
            code_verifier: verifier,
            scope: ONE_ID_SCOPE,
        }),
    });
    const data = await response.json();
    return typeof data?.id_token === 'string' && data.id_token !== '' ? data.id_token : null;
}

/**
 * Signs in to MyNISSAN OneID the way the NissanConnect Services app does (authorisation code with PKCE),
 * but posts the credentials to the sign-in form directly instead of showing it in a web view.
 * Never rejects.
 */
export async function loginWithOneId(email: string, password: string): Promise<OneIdLoginResult> {
    const serverError: OneIdLoginResult = { status: 'error', error: CarMakerClientErrors.SERVER_ERROR };
    try {
        const verifier = createCodeVerifier();
        const page = await fetch(buildAuthorizeUrl(codeChallenge(verifier)), { headers: HTML_HEADERS });
        const form = parseLoginForm(await page.text());
        if (form === null) return serverError;

        const action = resolveUrl(form.action, page.url || ONE_ID_BASE_URL);
        if (!action.startsWith(`${ONE_ID_BASE_URL}/`)) return serverError;

        const region = form.inputs.regionCode ?? '';
        const submitted = await fetch(action, {
            method: 'POST',
            headers: {
                ...HTML_HEADERS,
                'Content-Type': 'application/x-www-form-urlencoded',
                Origin: ONE_ID_BASE_URL,
                Referer: page.url || ONE_ID_BASE_URL,
            },
            body: formBody({
                ...form.inputs,
                userName: email,
                username: region === '' ? email : `${region}/${email}`,
                password,
            }),
        });
        const body = await submitted.text();
        const code = extractAuthorizationCode(body, submitted.url ?? '', submitted.headers?.get?.('location') ?? null);
        if (code === null) {
            // OneID shows the sign-in form again when it rejects the credentials.
            return parseLoginForm(body) === null
                ? serverError
                : { status: 'error', error: CarMakerClientErrors.INVALID_CREDENTIALS };
        }

        const idToken = await exchangeCode(code, verifier);
        return idToken === null ? serverError : { status: 'ok', idToken };
    } catch {
        return serverError;
    }
}
