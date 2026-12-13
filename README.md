# Smart Ambulance & Emergency Response System: clickable prototype

Group 6, System Design (2304411T), MIT Academy of Engineering.

This is a **front-end prototype with sample data**, not a working service. There is no backend or database. Sign-in codes, SMS, push notifications, location and travel time are simulated in the browser. Nothing is sent and no ambulance will come.

## Run it

Needs Node.js 20.19 or newer, and internet for the map tiles.

```
npm install
npm run dev
```

Open the address it prints (normally http://localhost:5173). That is the **Demo menu**.

| Command | Does |
|---|---|
| `npm run typecheck` | TypeScript check |
| `npm test` | Rule and translation tests |
| `npm run build` | Production build into `dist/` |

## Demo accounts

| Role | Person | Phone | Sign in with |
|---|---|---|---|
| Caller | Asha | 90000 00001 | any 6-digit code (`000000` shows the wrong-code message) |
| Driver | Ravi (MH-14-AB-1001) | 90000 00002 | password `drive123` |
| Dispatcher | Meera | 90000 00003 | password `dispatch123` |
| Hospital | Nitin, Sample City Hospital | 90000 00004 | password `hospital123` |
| Family | Sunita | 90000 00005 | no sign-in; opens the tracking link |

"Call dispatcher" dials the sample number 90000 00099.

## How the demo behaves

- Use **tabs of one browser**, one per role. They share data. Two different devices or browsers do **not** share data.
- A driver or hospital that is **not signed in** is played automatically. Signing in hands you that one ambulance or hospital; the others stay automatic.
- Travel is speeded up: each leg takes 25 to 60 seconds, while the screen shows realistic minutes.
- **Reset demo** restores the sample data and signs every role out in all tabs.

## 5-minute demo

**Before you start:** on the Demo menu press **Reset demo**. Open four tabs and sign in as Caller, Driver, Dispatcher and Hospital. Put the Dispatcher tab first. Reset again (and sign in again) before every rehearsal, so that Ravi is the nearest ambulance.

| Time | Tab | Do | Point out |
|---|---|---|---|
| 0:00 | Dispatcher | Show the command view | Queue and map share numbers; a breathing case is waiting because no driver took it; Kiran's location is old |
| 0:40 | Caller | **SOS**, then **Accident / trauma** | Two taps, no typing, 5-second countdown with Cancel |
| 1:00 | Driver | **Accept** within 30 s, then **Start driving** | Offer timer; one next-step button |
| 1:30 | Caller | Track tab | ETA, vehicle, driver, call button, notification |
| 2:00 | Driver | **Arrived at patient**, **Patient details** (name and a short note), **Save** | Details are optional |
| 2:30 | Driver | **Patient on board**, **Choose hospital**, **Confirm hospital** | Trip starts without waiting for the hospital |
| 3:00 | Hospital | New alert: **Accept**. Then **Beds and facilities** | Patient details and ETA; beds cannot go below zero |
| 3:40 | New tab | Demo menu, **Open tracking page** | Family sees only location, ETA and destination |
| 4:00 | Driver | **Hand over patient**; then reload the family tab | The link has stopped working |
| 4:20 | Dispatcher | Open request 3, **Assign** Imran, type a reason | Manual override; the reason is logged |
| 4:40 | Dispatcher | **Logs**, filter by request | Read-only audit trail |

Choose **Accident / trauma** for this script: it leads to Sample City Hospital, where Nitin works. Heart cases go to Sample Heart Centre, which is answered automatically.

### Extra things to show if asked

| Case | How |
|---|---|
| Offer times out | Leave the driver offer for 30 s |
| All ambulances busy | Raise several requests; the caller sees the queue message |
| Cancel after pickup is refused | Open the caller's Cancel dialog, then press Patient on board in the driver tab, then confirm the cancel |
| Network loss | In browser developer tools set the Driver tab to Offline, press the next step, then go back online |
| Message that cannot be delivered | Choose Someone else and give a family number ending `9999` |

## Time limits

Change them in a `.env.local` file, without editing code, then restart `npm run dev`:

```
VITE_OFFER_TIMEOUT_MS=45000
VITE_COUNTDOWN_MS=5000
VITE_HOSPITAL_REPLY_MS=60000
```

All names are in `src/domain/config.ts`, written the same way.

## Layout

| Folder | Holds |
|---|---|
| `src/domain/` | States, transitions, dispatch, hospital, duplicate and timer rules; unit tested |
| `src/store/` | Shared store, kept in `localStorage` and synced between tabs |
| `src/data/` | Sample data |
| `src/i18n/` | English, Hindi, Marathi |
| `src/components/` | Shared UI |
| `src/screens/` | One file per screen, named by screen ID |
| `docs/` | Specification, design guide, sample data, screenshots |

Besides the stack in `CLAUDE.md`, the only extra packages are `@fontsource/inter` and `@fontsource/noto-sans-devanagari`, so that text renders without a font website.

## Not built

Requirements that need a server (TLS, password hashing, encryption, backups, availability, load) are design targets only. Staff passwords are plain sample values.
