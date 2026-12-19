# Nissan support

The Nissan Micra EV uses the API of the NissanConnect Services app (`eu.nissan.nissanconnect.services`),
which runs on the same Kamereon platform as Renault, with a different sign-in and different hosts.
The endpoints come from the decompiled Android app, version 4.4.0.

Only the Micra EV (model code `HTB`) is supported, because it's the only model checked against a real car.
The sign-in step lists only vehicles with that model code (`isSupportedNissan`).
To add another model, check its endpoints with a real account first.

General pattern: see [packages-pattern.md](./packages-pattern.md).

> **Verified on a 2025 Micra** (`modelCode` `HTB`, `canGeneration` `C1A_HS EVO`, cross-badged, `ccsGen` `1`): sign-in, the rejection
> of a wrong password, token exchange and refresh, the vehicle list, battery status, mileage, charge history, climate status, and
> climate start and stop. The `location` endpoint returns a position. The app was checked on an Android phone; on an iOS simulator,
> only the sign-in, the vehicle list, the car model step, and the car page were checked.
> Not verified: the map in the app, charge start and stop (hidden on this car), a charge limit read from the car (refused),
> and the app on a physical iPhone.

## Check against a real account

To check the sign-in and every endpoint of this page with a real Nissan account, run the following command:

```
NISSAN_EMAIL=EMAIL NISSAN_PASSWORD=PASSWORD node scripts/nissan-check.mjs
```

Replace `EMAIL` and `PASSWORD` with the credentials of the account. The script only reads data: it sends no command to the car, and it
prints neither the password nor the tokens. It reports whether the sign-in returns the code with `response_mode=form_post` (the path
that iOS needs), the HTTP status and the field names of each endpoint, and the `modelCode`, `canGeneration`, and services of each vehicle.
With wrong credentials, the live server returns the sign-in form again, which Kelec reports as invalid credentials.

## Where the code is

```
src/lib/clients/carMakers/nissan/
├── nissanOneId.ts       MyNISSAN OneID sign-in: authorize page, credentials form, code, ID token
├── nissanSession.ts     Kamereon token: exchange, refresh, storage, one sign-in shared by simultaneous requests
└── nissanClient.ts      API calls: vehicles, battery, cockpit, location, climate, charges, charge limit, commands
src/lib/clients/accounts/nissanAccount.tsx          Account → NissanClient
src/lib/clients/apiHandlers/nissanApiHandler.tsx    battery status → values shown on the car page
src/packages/kelec-car-page/services/carLoaders/nissanCarLoader.ts
src/packages/kelec-login/services/sources/nissanLoginSource.ts
```

Climate, location, charge history, and charge control reuse the Renault sources (`RenaultHvacSource`, `RenaultLocationSource`,
`RenaultChargesSource`, `RenaultChargeControlSource`). These sources only call the generic `Account` methods, and the
Nissan responses use the same field names (`hvacStatus`, `gpsLatitude`, `chargeStartDate`, and so on).

## Sign-in

The app signs in with OAuth 2.0 (authorisation code with PKCE) in a web view. Kelec reproduces the flow with `fetch`:

1. `GET https://login.mynissan-account.com/oauth2/authorize` with `response_type=code`, `client_id`, `redirect_uri=com://wso2.service.nci`,
   `scope=openid name profile email offline_access`, `code_challenge` (S256, hashed natively by `RNSharedWidget.sha256Base64Url`), `locale`, `brand=Nissan`, and `client=mynissanapp`.
   The response is the sign-in page.
2. `POST` the form of that page (`../commonauth`) with its hidden fields (`sessionDataKey`, `regionCode`), `userName` (the email address),
   `username` (`REGION_CODE/EMAIL`, as the page's script builds it), and `password`.
3. Read the authorisation code from the response. If the sign-in form comes back, the credentials are wrong.
4. `POST https://login.mynissan-account.com/oauth2/token` (`grant_type=authorization_code`, `code`, `code_verifier`, no client secret). Keep the `id_token`.
5. `POST https://nci-bff-web-prod.apps.eu2.kamereon.io/bff-web/v1/oauth2/access_token?platform=Android` with the header
   `Authorization: ID_TOKEN` (no `Bearer` prefix). The response holds the Kamereon `access_token` and `refresh_token`.
6. To renew: `POST .../bff-web/v1/oauth2/refresh-token?platform=Android` with `Authorization: REFRESH_TOKEN` and the body
   `{"scope":"openid profile vehicles"}`. If the refresh fails, Kelec signs in again with the stored password.

Differences from the app, and why:

| Kelec | Reason |
|---|---|
| `response_mode=form_post` | The app intercepts the redirect to `com://wso2.service.nci` in its web view. `fetch` can't stop at that redirect on iOS, so Kelec asks for the code in a page. On Android, the HTTP stack returns the redirect without following it; Kelec reads the code from the `Location` header as well. |
| `prompt=login` | The HTTP stack keeps cookies between calls. Without it, adding a second Nissan account can reuse the session of the first one. |
| Credentials posted directly | The add-car flow asks for an email address and a password, like the other car makers. |

The OAuth `client_id` isn't in the APK: the app reads it from a native library (`libSecureAPIKey.so`) that the base APK doesn't contain.
The default value comes from the open-source [evcc](https://github.com/evcc-io/evcc) project. To override it, set `NISSAN_ONEID_CLIENT_ID` in `.env`.

Tokens are stored in the encrypted storage under `nissanTokens_<email>`. They're cleared when the car is removed and at sign-out.
The account JSON has no Nissan-specific field.

## Endpoints

All calls send `Authorization: Bearer ACCESS_TOKEN`, `Content-Type: application/vnd.api+json`, and `Accept: */*`
(the live `bff-web` answers `406` to `application/json` on `charges`, and to `application/vnd.api+json` on `battery-status`). Calls to `bff-web` also send
`isNewKMREnvironment: TRUE`, as the app does. Responses are JSON:API (`data.attributes`). After a `401` response, the token is renewed once.

| Data | Request | Used for |
|---|---|---|
| User ID | `GET user-adapter/v1/users/current` | Vehicle list |
| Vehicles | `GET bff-web/v1/users/{userId}/vehicle` | Add-car flow. `canGeneration` is stored under `<vin>/nissanCanGeneration`. Vehicles with an `iceEvFlag` other than `EV` are hidden. |
| Battery | `GET bff-web/v3/cars/{vin}/battery-status?canGen=CAN_GENERATION` | Car page |
| Mileage | `GET car-adapter/v2/cars/{vin}/cockpit` | Car page (`totalMileage`) |
| Charge limit | `GET bff-web/v1/cars/{vin}/minimum-charge-limit` | `stopChargingTarget`, saved like Renault's `socTarget` (see [car-type.md](./car-type.md)). That this field is the charge limit is inferred from its name and from the app's default of 80. |
| Location | `GET car-adapter/v1/cars/{vin}/location`; after a `404`, `POST car-adapter/v1/cars/{vin}/actions/refresh-location`, type `RefreshLocation` | Map |
| Climate status | `GET car-adapter/v1/cars/{vin}/hvac-status` | Climate card |
| Climate command | `POST car-adapter/v1/cars/{vin}/actions/hvac-start`, type `HvacStart`, `action` `start` (with `targetTemperature`), `stop`, or `cancel` | Climate card |
| Charge history | `GET bff-web/v1/cars/{vin}/charges?start=20000101&end=20401231`, then `GET car-adapter/v1/cars/{vin}/charges?start=2000-01-01&end=2040-12-31` | Charge history |
| Charge command | `POST car-adapter/v1/cars/{vin}/actions/charging-start`, type `ChargingStart`, `action` `start` or `stop` | Pause and resume on the battery card |
| Status refresh | `POST car-adapter/v1/cars/{vin}/actions/refresh-battery-status`, type `RefreshBatteryStatus` | `NissanClient.refreshBatteryStatus`, not called by the UI |

Hosts: `bff-web` is `https://nci-bff-web-prod.apps.eu2.kamereon.io/bff-web`, `car-adapter` is
`https://alliance-platform-caradapter-prod.apps.eu2.kamereon.io/car-adapter`, and `user-adapter` is
`https://alliance-platform-usersadapter-prod.apps.eu2.kamereon.io/user-adapter`.

### Battery status values

| Field | Values |
|---|---|
| `plugStatus` | `0` unplugged, `1` plugged, `-1` error |
| `chargingStatus` | `0` not charging, `0.1` waiting, `0.2` ended, `0.3` in progress, `0.4` flap open, `1` charging, `-1` error, `-1.1` unavailable |

`NissanApiHandler` reports a charge only when the car is plugged in with the status `1`, like the app (`BatteryStatus.isBatteryCharging`). The statuses `0.1` and `0.3` are shown as a scheduled charge, as for Renault. The range is `batteryAutonomy`, otherwise `rangeHvacOff`, otherwise `rangeHvacOn`.
The API gives no power in kW (`chargePower` is a level from 1 to 3), so the charging power is estimated from the remaining time, as for Hyundai.

### What is confirmed

Without a token, every `bff-web` path of the table answers `401` on the live server, and an unknown path answers `404`: the routes exist.
The `car-adapter` and `user-adapter` hosts answer `401` to any path, so this check says nothing about them.
The token calls answer `invalid_grant` and `Missing parameter, 'refresh_token'` to empty requests.

Paths, hosts, request bodies, header formats, and field names are read from the app's code. The live check with a Micra confirmed
the `Bearer` token type and `userId` at the root of the `users/current` response. Still inferred: the `iceEvFlag` values other than `EV`,
and `stopChargingTarget`, which the Micra doesn't return.

## Micra EV

The APK never uses the word Micra, but it has the Micra's model code: `HTB` (`Vehicle.MODEL_B1322`). A real 2025 Micra returns
`modelCode` `HTB` in the vehicle list. It is also what the APK calls an *XFK* vehicle: cross-badged, with `ccsGen` `1`
(`Vehicle.isCCS2XFKVehicle`). For an XFK EV, the app requires the services `366` for climate (`hasFeatureHvac`), `344` for the charge
history (`hasChargingHistory`), `202` for the odometer (`isXFKHasOdometerUid`), and `97` for horn and lights. The Micra's activated
services are `12`, `97`, `107`, `202`, `299`, `308`, `317`, `319`, `344`, and `366`.

What the live service returns for a Micra:

- **Battery:** `lastUpdateTime`, `batteryLevel`, `batteryTemperature`, `batteryAutonomy`, and `chargingStatus`. `plugStatus` and
  `chargingRemainingTime` are sometimes missing: they were absent on one day and present the next, with a cable connected.
  When `plugStatus` is missing, `NissanApiHandler` reads the plug state from `chargingStatus` (any value above `0`).
- **Location:** `404` until the car has sent a position, then `200`. After a `404`, `NissanClient.getLocation` sends
  `actions/refresh-location` (type `RefreshLocation`), so that a later reading can succeed.
- **Charge history:** `404` "No charge history" for a car that has never charged, on both URLs: Kelec shows an empty history.
  After the first charges, both URLs answer `200` with the charges in the Renault format, and Kelec lists them.
- **Climate status:** `hvacStatus`, `internalTemperature`, and `lastUpdateTime`.

| Micra | Kelec |
|---|---|
| `v3/battery-status?canGen=` answers `200`; the `car-adapter` `v1` path answers `500` | Uses the `v3` path |
| `v2/cockpit` answers `200` with `totalMileage`; `v1` answers `501` | Uses `v2` |
| `location` and `hvac-status` answer `200`; climate start and stop work | Same paths |
| `charges` answers `200` on `car-adapter` with `yyyy-MM-dd` dates | Tries the app's `bff-web` URL first, then this one |
| `minimum-charge-limit` answers `403` | Treated as unsupported: the owner enters the limit (see [Charge limit and charging power](#charge-limit-and-charging-power)) |
| Charge start (service `299`) is listed, charge stop (`303`) isn't | Charge control is hidden unless both services are activated (`nissanSupportsChargeControl`, stored under `<vin>/nissanServices`) |
| `hvac-status` has no target or outside temperature | Not used |

The vehicle list has the same fallback: the app's `v1/users/{userId}/vehicle`, then `v5/users/{userId}/cars`, which open-source clients use.

## Car catalogue

The Kelec API catalogue (`/brands`) doesn't list Nissan, and the car model step requires a brand, a model, and a battery.
The app has no local fallback: until the API lists Nissan, a Nissan owner can't complete the car model step.

Entries to add to the API:

| Kind | Values |
| --- | --- |
| Brand | `name: nissan` (must match `CarMaker.NISSAN`), `display_name: Nissan` |
| Model | `name: micra_ev` (suggested), `display_name: Micra`, `engine_type: ELEC` |
| Battery | `size: 40`, `max_ac_power: 11`, `max_dc_power: 80` |
| Battery | `size: 52`, `max_ac_power: 11`, `max_dc_power: 100` |

The battery figures match Nissan's UK specifications for the Micra.

## Charge limit and charging power

The Micra doesn't report its charge limit (`minimum-charge-limit` answers `403`) or a charging power. Kelec estimates the power
from the energy left to charge and `chargingRemainingTime`, so it needs the limit: with a limit of 100% assumed, a car that stops
at 80% shows a power that is too high (about 12 kW instead of 7.4 kW on a home charger).

The owner therefore enters the limit in the car model screen, as for the Renault models that have a slider (`ChargeLimitSlider`).
`CarType.getChargingLimit` returns it for every Nissan, and `NissanApiHandler` uses it unless the car reports a limit.
The slider shows a hint that the limit is used for the power estimate once the translation key
`chargingLimitUsedForPowerEstimate` exists; until then, the hint is hidden.

## Limits

- **Not implemented from the app:** action status polling (`GET polling/v1/cars/{vin}/actions/status`), charge and climate schedules
  (`ev/settings`, `charging-settings`), setting the charge limit, lock status, and the request body variant of the third-generation Leaf
  climate screen (seat and steering wheel heating).
- **Other models:** a Leaf, an Ariya, or any other Nissan on the account isn't listed at sign-in.
- **Native code:** iOS widgets, the Apple Watch app, and Siri report a server error for a Nissan car (`NissanApiClient` in the `renaultApi` package).
  On Android, a Nissan car is an unknown car maker, handled like Hyundai (see [native-android.md](./native-android.md)).
- **Logo:** `nissan_black.png` and `nissan_white.png` are renders of `Nissan 2020 logo.svg` from Wikimedia Commons, which lists it as public domain (below the threshold of originality) and as a trademark.
- **Demo mode** is unchanged.
