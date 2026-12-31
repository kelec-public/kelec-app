#!/usr/bin/env node
// Checks the Nissan sign-in and the endpoints of docs/nissan.md against the live service, with a real account.
// Usage: NISSAN_EMAIL=you@example.com NISSAN_PASSWORD=... node scripts/nissan-check.mjs
// It only reads data: no command is sent to the car. Tokens and the password are never printed.
import { createHash, randomBytes } from 'node:crypto';
import net from 'node:net';

// Node gives each address 250 ms before it tries the next one. On a slow link, or one whose IPv6 route is broken,
// every attempt times out and fetch fails before any connection is made.
net.setDefaultAutoSelectFamilyAttemptTimeout(5000);

const AUTH = 'https://login.mynissan-account.com';
const BFF = 'https://nci-bff-web-prod.apps.eu2.kamereon.io/bff-web';
const CAR = 'https://alliance-platform-caradapter-prod.apps.eu2.kamereon.io/car-adapter';
const USER = 'https://alliance-platform-usersadapter-prod.apps.eu2.kamereon.io/user-adapter';
const REDIRECT_URI = 'com://wso2.service.nci';
const CLIENT_ID = process.env.NISSAN_ONEID_CLIENT_ID ?? 'ZM3WK7ax1OtQKYQ8Qqzcv5VgiA8a';
const SCOPE = 'openid name profile email offline_access';

const { NISSAN_EMAIL: email, NISSAN_PASSWORD: password } = process.env;
if (!email || !password) {
    console.error('Set NISSAN_EMAIL and NISSAN_PASSWORD.');
    process.exit(2);
}

const cookies = new Map();
const report = (label, result) => console.log(`${String(result).padEnd(28)} ${label}`);

/** fetch that keeps cookies and follows http(s) redirects itself, so that a redirect to the app's scheme stays visible. */
async function browse(url, init = {}) {
    for (let hop = 0; hop < 10; hop++) {
        const response = await fetch(url, {
            ...init,
            redirect: 'manual',
            headers: { Accept: 'text/html,*/*', ...init.headers, Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') },
        });
        for (const cookie of response.headers.getSetCookie()) {
            const [pair] = cookie.split(';');
            cookies.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1));
        }
        const location = response.headers.get('location');
        if (response.status < 300 || response.status >= 400 || !location) return { response, url, redirect: null };
        const next = new URL(location, url).toString();
        if (!next.startsWith('http')) return { response, url, redirect: next };
        url = next;
        init = {};
    }
    throw new Error('Too many redirects');
}

const inputsOf = html => Object.fromEntries([...html.matchAll(/<input\b[^>]*>/gi)].map(([tag]) => [
    /[\s"']name\s*=\s*["']([^"']*)/i.exec(tag)?.[1],
    (/[\s"']value\s*=\s*["']([^"']*)/i.exec(tag)?.[1] ?? '').replace(/&amp;/g, '&'),
]).filter(([name]) => name));

async function signIn(formPost) {
    cookies.clear();
    const verifier = randomBytes(48).toString('base64url');
    const params = new URLSearchParams({
        response_type: 'code', redirect_uri: REDIRECT_URI, client_id: CLIENT_ID, state: 'request_0', scope: SCOPE,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
        ...(formPost ? { response_mode: 'form_post' } : {}), prompt: 'login', locale: 'en_GB', brand: 'Nissan', client: 'mynissanapp',
    });
    const page = await browse(`${AUTH}/oauth2/authorize?${params}`);
    const html = await page.response.text();
    const form = /<form\b[^>]*id="loginForm"[\s\S]*?<\/form>/i.exec(html)?.[0];
    if (!form) throw new Error('sign-in form not found');
    const inputs = inputsOf(form);
    const action = new URL(/<form\b[^>]*\saction\s*=\s*["']([^"']*)/i.exec(form)[1], page.url).toString();

    const posted = await browse(action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: AUTH, Referer: page.url },
        body: new URLSearchParams({ ...inputs, userName: email, username: inputs.regionCode ? `${inputs.regionCode}/${email}` : email, password }),
    });
    const body = posted.redirect ? '' : await posted.response.text();
    const code = posted.redirect ? new URL(posted.redirect).searchParams.get('code') : inputsOf(body).code;
    const how = posted.redirect ? 'redirect to the app scheme' : body.includes('sessionDataKey') && body.includes('name="password"') ? 'sign-in form again (credentials rejected?)' : 'page';
    if (!code) throw new Error(`no authorisation code (${how})`);

    const token = await (await fetch(`${AUTH}/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', client_id: CLIENT_ID, code, redirect_uri: REDIRECT_URI, code_verifier: verifier, scope: SCOPE }),
    })).json();
    if (!token.id_token) throw new Error(`no id_token (${token.error ?? 'unknown error'})`);
    return { idToken: token.id_token, how };
}

const mask = vin => `${vin.slice(0, 6)}…${vin.slice(-3)}`;

let idToken;
for (const formPost of [true, false]) {
    const label = `OneID sign-in ${formPost ? 'with response_mode=form_post (used by Kelec, needed on iOS)' : 'with a redirect (Android fallback)'}`;
    try {
        const result = await signIn(formPost);
        idToken ??= result.idToken;
        report(label, `OK, code in a ${result.how}`);
    } catch (error) {
        const cause = error.cause ? ` (${error.cause.code ?? error.cause.name}: ${error.cause.message})` : '';
        report(label, `FAILED: ${error.message}${cause}`);
    }
}
if (!idToken) process.exit(1);

const kamereon = await (await fetch(`${BFF}/v1/oauth2/access_token?platform=Android`, {
    method: 'POST', headers: { Authorization: idToken, 'Content-Type': 'application/vnd.api+json' },
})).json();
report('Kamereon token', kamereon.access_token ? `OK (refresh token: ${kamereon.refresh_token ? 'yes' : 'no'})` : `FAILED: ${JSON.stringify(kamereon).slice(0, 120)}`);
if (!kamereon.access_token) process.exit(1);

async function api(url) {
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${kamereon.access_token}`, 'Content-Type': 'application/vnd.api+json', Accept: '*/*', ...(url.startsWith(BFF) ? { isNewKMREnvironment: 'TRUE' } : {}) },
    });
    return { status: response.status, json: await response.json().catch(() => null) };
}

const refreshed = await (await fetch(`${BFF}/v1/oauth2/refresh-token?platform=Android`, {
    method: 'POST', headers: { Authorization: kamereon.refresh_token ?? '', 'Content-Type': 'application/vnd.api+json' }, body: JSON.stringify({ scope: 'openid profile vehicles' }),
})).json().catch(() => ({}));
report('Token refresh', refreshed.access_token ? 'OK' : 'FAILED');

const current = await api(`${USER}/v1/users/current`);
const userId = current.json?.userId ?? current.json?.data?.attributes?.userId ?? current.json?.data?.id;
report('users/current', `${current.status}, userId ${userId ? 'found' : `missing, keys: ${Object.keys(current.json ?? {})}`}`);

let vehicles = [];
for (const path of [`/v1/users/${userId}/vehicle`, `/v5/users/${userId}/cars`]) {
    const list = await api(BFF + path);
    report(`vehicle list ${path.replace(userId, '{userId}')}`, `${list.status}, ${Array.isArray(list.json?.data) ? `${list.json.data.length} vehicle(s)` : 'no data array'}`);
    if (vehicles.length === 0 && Array.isArray(list.json?.data)) vehicles = list.json.data;
}

for (const vehicle of vehicles) {
    const vin = vehicle.vin;
    const services = (vehicle.services ?? []).filter(s => s.activationState === 'ACTIVATED' || s.state === 'ACTIVATED').map(s => s.id);
    console.log(`\n${mask(vin)}: modelName=${vehicle.modelName} modelCode=${vehicle.modelCode} canGeneration=${vehicle.canGeneration} iceEvFlag=${vehicle.iceEvFlag} crossBadged=${vehicle.crossBadged} ccsGen=${vehicle.ccsGen}`);
    console.log(`  activated services: ${services.join(', ') || `none read (service keys: ${Object.keys(vehicle.services?.[0] ?? {})})`}`);
    const calls = {
        'battery-status (bff v3)': `${BFF}/v3/cars/${vin}/battery-status?canGen=${encodeURIComponent(vehicle.canGeneration ?? '')}`,
        'battery-status (car-adapter v1, older Leaf)': `${CAR}/v1/cars/${vin}/battery-status`,
        'cockpit (v2)': `${CAR}/v2/cars/${vin}/cockpit`,
        'location': `${CAR}/v1/cars/${vin}/location`,
        'hvac-status': `${CAR}/v1/cars/${vin}/hvac-status`,
        'minimum-charge-limit': `${BFF}/v1/cars/${vin}/minimum-charge-limit`,
        'trip-history (today)': `${CAR}/v1/cars/${vin}/trip-history?start=${new Date().toISOString().slice(0, 10)}&end=${new Date().toISOString().slice(0, 10)}&type=0`,
        'charges (bff, yyyyMMdd)': `${BFF}/v1/cars/${vin}/charges?start=20000101&end=20401231`,
        'charges (car-adapter, yyyy-MM-dd)': `${CAR}/v1/cars/${vin}/charges?start=2000-01-01&end=2040-12-31`,
    };
    if (process.env.NISSAN_EXPLORE) {
        // Read endpoints of Renault's car-adapter, as listed by the open-source renault-api client (`_KCA_GET_ENDPOINTS`).
        // The server rejects a range that ends after today.
        const today = new Date().toISOString().slice(0, 10).replaceAll('-', '');
        const days = `start=${today.slice(0, 4)}0101&end=${today}`;
        const months = `start=${today.slice(0, 4)}01&end=${today.slice(0, 6)}`;
        const renaultPaths = [
            'v2/cars/VIN', 'v2/cars/VIN/battery-status', 'v1/cars/VIN/cockpit', 'v1/cars/VIN/charge-mode', 'v1/cars/VIN/charging-settings',
            `v1/cars/VIN/charge-history?type=day&${days}`, `v1/cars/VIN/charge-history?type=month&${months}`, `v1/cars/VIN/charges?${days}`,
            'v1/cars/VIN/hvac-settings', `v1/cars/VIN/hvac-history?type=day&${days}`, `v1/cars/VIN/hvac-history?type=month&${months}`,
            `v1/cars/VIN/hvac-sessions?${days}`, 'v1/cars/VIN/lock-status', 'v1/cars/VIN/notification-settings', 'v1/cars/VIN/pressure',
            'v1/cars/VIN/res-state',
        ];
        for (const path of renaultPaths) calls[`explore ${path}`] = `${CAR}/${path.replace('VIN', vin)}`;
    }
    for (const [label, url] of Object.entries(calls)) {
        const { status, json } = await api(url);
        const attributes = json?.data?.attributes ?? json?.data ?? json ?? {};
        const detail = status === 200
            ? `fields: ${Object.keys(attributes).join(', ')}${Array.isArray(attributes.charges) ? ` (${attributes.charges.length} charges)` : ''}`
            : JSON.stringify(json?.errors?.[0]?.detail ?? json?.error ?? '').slice(0, 100);
        report(`  ${label}`, `${status} ${detail}`.slice(0, 400));
        if (label === 'explore v2/cars/VIN/battery-status' && status === 200) {
            for (const [field, value] of Object.entries(attributes)) console.log(`    ${field} = ${JSON.stringify(value)}`);
        }
        if (label.startsWith('battery') && status === 200) {
            console.log(`    batteryLevel=${attributes.batteryLevel} plugStatus=${attributes.plugStatus} chargingStatus=${attributes.chargingStatus} chargeStatus=${attributes.chargeStatus} chargingRemainingTime=${attributes.chargingRemainingTime} batteryAutonomy=${attributes.batteryAutonomy} lastUpdateTime=${attributes.lastUpdateTime}`);
        }
    }
}
