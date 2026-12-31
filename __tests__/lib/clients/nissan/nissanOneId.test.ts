import { CarMakerClientErrors } from "../../../../src/lib/clients/carMakers/carMakerClient";
import {
    ONE_ID_REDIRECT_URI,
    buildAuthorizeUrl,
    codeChallenge,
    createCodeVerifier,
    extractAuthorizationCode,
    loginWithOneId,
    parseLoginForm,
    resolveUrl,
} from "../../../../src/lib/clients/carMakers/nissan/nissanOneId";

// The hash is native (CryptoKit, MessageDigest): Node's digest stands in for it here.
jest.mock('../../../../src/specs/NativeRNSharedWidget', () => ({
    __esModule: true,
    default: () => ({
        sha256Base64Url: (value: string) => jest.requireActual('crypto').createHash('sha256').update(value).digest('base64url'),
    }),
}));

const LOGIN_PAGE_URL = 'https://login.mynissan-account.com/authenticationendpoint/login.do?client_id=abc';

const LOGIN_PAGE = `
<html><body>
<form action="/search"><input name="q" value="" /></form>
<form action="../commonauth" method="post" id="loginForm">
    <input class="input-large" type="hidden" id="regionCode"
        class="form-control" name="regionCode" value="NG" />
    <input type="hidden" id="username" name="username" value="NG" />
    <input id="userName" name="userName" type="text" placeholder="PLEASE ENTER YOUR EMAIL ADDRESS" />
    <input id="password" name="password" type="password" autocomplete="off" />
    <input type="hidden" name="sessionDataKey" value='2b3f87c7-41cc&amp;x' />
</form>
</body></html>`;

const FORM_POST_PAGE = `
<html><body onload="document.forms[0].submit()">
<form method="post" action="com://wso2.service.nci">
    <input type="hidden" name="code" value="the-code"/>
    <input type="hidden" name="state" value="request_0"/>
</form></body></html>`;

const response = (body: string, url = '', location: string | null = null) => ({
    url,
    text: async () => body,
    json: async () => JSON.parse(body),
    headers: { get: (name: string) => (name.toLowerCase() === 'location' ? location : null) },
});

describe('codeChallenge', () => {
    it('computes the PKCE challenge of RFC 7636', () => {
        expect(codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
    });
});

describe('OneID helpers', () => {
    it('creates a verifier of unreserved characters', () => {
        expect(createCodeVerifier()).toMatch(/^[A-Za-z0-9_-]{64}$/);
        expect(createCodeVerifier(() => 0)).toBe('A'.repeat(64));
    });

    it('builds the authorize URL of the app, asking for the code in a page', () => {
        const url = buildAuthorizeUrl('challenge');
        expect(url.startsWith('https://login.mynissan-account.com/oauth2/authorize?')).toBe(true);
        const params = new URLSearchParams(url.split('?')[1]);
        expect(params.get('redirect_uri')).toBe(ONE_ID_REDIRECT_URI);
        expect(params.get('code_challenge')).toBe('challenge');
        expect(params.get('code_challenge_method')).toBe('S256');
        expect(params.get('scope')).toBe('openid name profile email offline_access');
        expect(params.get('response_mode')).toBe('form_post');
        expect(params.get('prompt')).toBe('login');
    });

    it('finds the sign-in form and its hidden fields', () => {
        expect(parseLoginForm(LOGIN_PAGE)).toEqual({
            action: '../commonauth',
            inputs: { regionCode: 'NG', username: 'NG', userName: '', password: '', sessionDataKey: '2b3f87c7-41cc&x' },
        });
        expect(parseLoginForm('<html><form action="/x"><input name="q"/></form></html>')).toBeNull();
    });

    it('resolves the form action against the page', () => {
        expect(resolveUrl('../commonauth', LOGIN_PAGE_URL)).toBe('https://login.mynissan-account.com/commonauth');
        expect(resolveUrl('/commonauth', LOGIN_PAGE_URL)).toBe('https://login.mynissan-account.com/commonauth');
        expect(resolveUrl('check.do', LOGIN_PAGE_URL)).toBe('https://login.mynissan-account.com/authenticationendpoint/check.do');
        expect(resolveUrl('https://example.com/a', LOGIN_PAGE_URL)).toBe('https://example.com/a');
    });

    it('reads the code from a form_post page or from the redirect', () => {
        expect(extractAuthorizationCode(FORM_POST_PAGE, '', null)).toBe('the-code');
        const livePage = '<form method="post" action="com://wso2.service.nci">\n<input type="hidden" name="code"value="live-code"/>\n<input type="hidden" name="state"value="request_0"/>\n<input type="submit" value="Submit"></form>';
        expect(extractAuthorizationCode(livePage, '', null)).toBe('live-code');
        expect(extractAuthorizationCode('', '', 'com://wso2.service.nci?code=abc%2B1&state=request_0')).toBe('abc+1');
        expect(extractAuthorizationCode('', 'com://wso2.service.nci?state=request_0&code=xyz', null)).toBe('xyz');
        expect(extractAuthorizationCode(LOGIN_PAGE, LOGIN_PAGE_URL, null)).toBeNull();
        expect(extractAuthorizationCode('', '', 'com://wso2.service.nci?error=access_denied')).toBeNull();
    });
});

describe('loginWithOneId', () => {
    it('posts the credentials with the hidden fields, then exchanges the code', async () => {
        const fetchMock = jest.fn()
            .mockResolvedValueOnce(response(LOGIN_PAGE, LOGIN_PAGE_URL))
            .mockResolvedValueOnce(response(FORM_POST_PAGE))
            .mockResolvedValueOnce(response(JSON.stringify({ id_token: 'the-id-token', access_token: 'a' })));
        global.fetch = fetchMock;

        expect(await loginWithOneId('me@example.com', 'pass word')).toEqual({ status: 'ok', idToken: 'the-id-token' });

        const [authorizeUrl] = fetchMock.mock.calls[0];
        const challenge = new URLSearchParams(authorizeUrl.split('?')[1]).get('code_challenge');

        const [postUrl, postInit] = fetchMock.mock.calls[1];
        expect(postUrl).toBe('https://login.mynissan-account.com/commonauth');
        const posted = new URLSearchParams(postInit.body);
        expect(posted.get('sessionDataKey')).toBe('2b3f87c7-41cc&x');
        expect(posted.get('regionCode')).toBe('NG');
        expect(posted.get('userName')).toBe('me@example.com');
        expect(posted.get('username')).toBe('NG/me@example.com');
        expect(posted.get('password')).toBe('pass word');

        const [tokenUrl, tokenInit] = fetchMock.mock.calls[2];
        expect(tokenUrl).toBe('https://login.mynissan-account.com/oauth2/token');
        const exchanged = new URLSearchParams(tokenInit.body);
        expect(exchanged.get('grant_type')).toBe('authorization_code');
        expect(exchanged.get('code')).toBe('the-code');
        expect(codeChallenge(exchanged.get('code_verifier') ?? '')).toBe(challenge);
    });

    it('accepts the code from a redirect that the HTTP stack did not follow', async () => {
        global.fetch = jest.fn()
            .mockResolvedValueOnce(response(LOGIN_PAGE, LOGIN_PAGE_URL))
            .mockResolvedValueOnce(response('', '', 'com://wso2.service.nci?code=redirect-code&state=request_0'))
            .mockResolvedValueOnce(response(JSON.stringify({ id_token: 'token' })));

        expect(await loginWithOneId('me@example.com', 'password')).toEqual({ status: 'ok', idToken: 'token' });
    });

    it('reports invalid credentials when the sign-in form comes back', async () => {
        global.fetch = jest.fn()
            .mockResolvedValueOnce(response(LOGIN_PAGE, LOGIN_PAGE_URL))
            .mockResolvedValueOnce(response(LOGIN_PAGE, LOGIN_PAGE_URL));

        expect(await loginWithOneId('me@example.com', 'wrong'))
            .toEqual({ status: 'error', error: CarMakerClientErrors.INVALID_CREDENTIALS });
    });

    it('reports a server error for any other failure', async () => {
        const serverError = { status: 'error', error: CarMakerClientErrors.SERVER_ERROR };

        global.fetch = jest.fn().mockResolvedValueOnce(response('<html>maintenance</html>'));
        expect(await loginWithOneId('me@example.com', 'password')).toEqual(serverError);

        global.fetch = jest.fn().mockRejectedValueOnce(new Error('Network request failed'));
        expect(await loginWithOneId('me@example.com', 'password')).toEqual(serverError);

        global.fetch = jest.fn()
            .mockResolvedValueOnce(response(LOGIN_PAGE, LOGIN_PAGE_URL))
            .mockResolvedValueOnce(response('<html>consent needed</html>'));
        expect(await loginWithOneId('me@example.com', 'password')).toEqual(serverError);

        global.fetch = jest.fn()
            .mockResolvedValueOnce(response(LOGIN_PAGE, LOGIN_PAGE_URL))
            .mockResolvedValueOnce(response(FORM_POST_PAGE))
            .mockResolvedValueOnce(response(JSON.stringify({ error: 'invalid_grant' })));
        expect(await loginWithOneId('me@example.com', 'password')).toEqual(serverError);
    });
});
