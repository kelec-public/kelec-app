import React from "react";
import { render, screen } from "@testing-library/react-native";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { AppErrorBoundary } from "../../src/AppErrorBoundary";

function Crash(): React.JSX.Element {
    throw new Error('boom');
}

/** Comme dans l'app : l'écran d'erreur utilise le thème. */
const renderCrash = () => render(
    <ThemeProvider value={DefaultTheme}>
        <AppErrorBoundary><Crash /></AppErrorBoundary>
    </ThemeProvider>,
);

const globals = globalThis as unknown as { __DEV__: boolean; fetch: typeof fetch };
const originalDev = globals.__DEV__;
const originalFetch = globals.fetch;
let fetchMock: jest.Mock;

beforeEach(() => {
    fetchMock = jest.fn(() => Promise.resolve({ ok: true }));
    globals.fetch = fetchMock as unknown as typeof fetch;
    // React affiche l'erreur attrapée dans la console : sans intérêt ici
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
    globals.__DEV__ = originalDev;
    globals.fetch = originalFetch;
    jest.restoreAllMocks();
});

test('en production, un crash est envoyé à api.kelec.app', () => {
    globals.__DEV__ = false;
    renderCrash();

    expect(screen.getByText('Something went wrong.')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.kelec.app/api/v1/crashes');
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toMatchObject({ message: 'boom', platform: 'react-native' });
});

test("en debug, rien n'est envoyé", () => {
    globals.__DEV__ = true;
    renderCrash();

    expect(screen.getByText('Something went wrong.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
});
