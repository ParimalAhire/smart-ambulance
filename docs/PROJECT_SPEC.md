# Smart Ambulance & Emergency Response System: build specification

Group 6, System Design (2304411T), MIT Academy of Engineering.
This file is the single source of truth. It is taken from our System Design report, which is based on our SRS, UML and HCI documents.

## 0. Scope of this build

A **clickable prototype** with sample data, built from scratch. No backend. Login, SMS, push, location and travel time are simulated in the browser; say so on the demo menu page. The entities and API in section 10 describe the intended system and are for naming only. Requirements that need a server (TLS, hashing, backups, availability, load) are design targets and are not built.

## 1. Product in one paragraph

A caller presses one SOS button. The system offers the request to the fastest available ambulance, shows the caller a live map and ETA, lets the driver confirm a suggested hospital, sends that hospital a pre-arrival alert, sends the family a tracking link, and gives a dispatcher full oversight with an audit log.

## 2. Roles and screens to build

Caller (patient or bystander), Family (link only, no login), Driver/Paramedic, Dispatcher, Hospital staff. There is **no admin role in the user interface**.

### Do not build
Admin panel, simulation page, clinical diagnosis or advice, AI, ambulance-type selection, payments, in-app calling, traffic-signal control, IoT or wearable monitoring, medical profile (blood group, allergies, medical notes).

## 3. No forms during an emergency

The caller never fills in a form to get an ambulance. The path is: **SOS button -> tap a type (or Send) -> 5-second countdown -> tracking**.

- Caller request screens have **no** fields for name, landmark, address text, notes, symptoms, latitude or longitude.
- The only optional entry is the patient's family phone number, shown only after choosing "Someone else".
- Name, phone and emergency contact are collected once at registration, not during an emergency.
- Driver patient details (D-04) are optional, can be skipped, and never block the next step. Keep them to name, age and one short condition note. No symptom checklists or resource forms.
- Hospital Accept/Decline needs no typing. Dispatcher typing is limited to phone requests and reasons.

## 4. Self and someone else

The request is recorded under the logged-in account (the requester). "Myself" is the default.

| | Myself | Someone else |
|---|---|---|
| Location | Phone GPS, adjustable pin | Phone GPS, move the pin if the patient is elsewhere |
| Tracking link SMS | Requester's emergency contact | Only the patient's family number |
| No family number | Not applicable | No SMS until the driver adds one |
| Live tracking in app | Requester | Requester, until the trip closes |

This section refines REQ-TRK-03.

A caller who has not registered can use a "Call dispatcher" button on the sign-in screen.

## 5. Screens

Caller and driver screens are phone screens (web pages designed for a 390 px phone width). Dispatcher and hospital screens are for desktop or tablet. The family page is for phone width.

| ID | Screen | Key elements |
|---|---|---|
| C-01 | Language and welcome | English, Hindi, Marathi; Continue |
| C-02 | Register or OTP login | Name, phone, emergency contact, OTP with autofill and paste |
| C-03 | Home / SOS | Giant SOS button, location status, Call dispatcher |
| C-04 | Type and location | Five type chips (default Other), self or other, family number, pin by tap or nudge |
| C-05 | Countdown | Large ring and number, large Cancel, vibration |
| C-06 | Live tracking | Map, ETA, ambulance details, stepper, cancel until pickup |
| C-07 | Cancel confirmation | "Cancel this request?"; only reachable from tracking |
| D-01 | Availability | Large switch, disabled with explanation during a trip |
| D-02 | Incoming offer | Type, distance, ETA, 30 s ring, Accept and Reject |
| D-03 | Trip and navigation | Route, tap-to-call, stepper, Next step |
| D-04 | Patient details | Optional fields, family number, Patient not found |
| D-05 | Hospital choice | Ranked list with beds, facility, time and data age |
| W-01 | Command view | Queue by priority then age, live map, alerts; shared marker numbers |
| W-02 | Request detail | Timeline, Assign, Reassign, Change hospital, Verify, Close with reason |
| W-03 | Phone request | Phone, type, location; same components as caller app |
| W-04 | Log viewer | Filters; read-only table |
| H-01 | Incoming patients | Alert cards, Accept and Decline, new alert pinned with sound |
| H-02 | Beds and facilities | Stepper, facility toggles, last updated |
| F-01 | Family tracking | Map, ETA, destination; no patient data |

## 6. Task flows

- **Caller:** open app; tap SOS; optionally choose Someone else or adjust the pin; tap a type, or Send if unknown; 5-second countdown with Cancel and vibration; tracking screen. Two taps plus the countdown at its simplest.
- **Driver:** full-screen offer with 30-second ring; Accept or Reject; trip screen with navigation, caller phone and one "Next step" button; optional patient details at pickup; confirm hospital; hand over.
- **Dispatcher:** highlighted alert in the queue; open it; see nearby ambulances and location age; Assign or Change hospital; the override and reason are logged.
- **Hospital:** alert card with type, details, ETA and sound; Accept or Decline; update beds with a stepper.
- **Family:** open the SMS link; see map, ETA and hospital name.

Navigation: caller bottom bar Home, Track, Profile. Driver bottom bar Trip, Availability (active trip takes over). Dispatcher left rail: Command view, Phone request, Logs. Hospital two tabs: Incoming patients, Beds and facilities. During an active emergency no screen is more than two taps from SOS, trip status or the phone fallback.

## 7. Request states

| Status | Meaning | Next |
|---|---|---|
| Requested | SOS received or entered by dispatcher | Offered, Unfulfilled, Cancelled |
| Offered | Sent to one ambulance, which is locked | Accepted, Requested, Cancelled |
| Accepted | Driver accepted | En route, Requested, Cancelled |
| En route | Travelling to patient | Reached patient, Requested, Cancelled |
| Reached patient | Crew is with the patient | Picked up, Patient not found, Requested, Cancelled |
| Picked up | On board; hospital being chosen | Going to hospital |
| Going to hospital | Driver confirmed the hospital | Handed over |
| Handed over | Hospital received the patient | Closed |
| Closed, Cancelled, Patient not found, Unfulfilled | End states | none |

Rules:
- "Going to hospital" starts when the driver confirms. It does **not** wait for the hospital to accept. The hospital reply (pending, accepted, declined, no reply) is stored on the alert, never blocks or rewinds the trip.
- Return to Requested means rejection, timeout or breakdown before pickup.
- The caller may cancel in any state before Picked up: cancel at once, free the ambulance, notify the driver. No dispatcher approval. After pickup, refuse, and alert the dispatcher (the alert must be saved).
- The driver records Patient not found. Only a dispatcher sets Unfulfilled, with a reason.
- Cancelling during the countdown creates no request at all.
- Every end state, including closing as a duplicate, releases the ambulance and expires the tracking link.

Labels and colours shown to users (never show raw enum values):

| Status | Icon | Colour | Label |
|---|---|---|---|
| Requested | Hourglass | Amber | Finding an ambulance |
| Offered | Bell | Amber | Waiting for driver |
| Accepted, En route | Ambulance | Blue | Ambulance on the way |
| Reached patient | Pin | Blue | Crew is with the patient |
| Picked up, Going to hospital | Hospital | Blue | Heading to hospital |
| Handed over, Closed | Check | Green | Patient handed over |
| Unfulfilled, Cancelled, Patient not found | Cross | Red | Request ended (if Unfulfilled: no ambulance could be sent, with Call dispatcher) |

## 8. Dispatch, hospital and timing rules

**Ambulance offer:** candidates are available, unlocked, location no older than 30 s, and have not rejected or missed this request. Shortlist by straight-line distance (size configurable), rank by travel time, lock with a conditional update, push the offer, start a 30 s timer. On rejection or timeout release and try the next. If none remains, queue by priority and alert the dispatcher.

**Priority:** cardiac and breathing (equal), then accident or trauma, pregnancy, other; oldest first within a level.

**Hospital suggestion:** exclude hospitals with no free bed, without the required facility, or that already declined this request; rank by travel time; show beds, facility and data age.

**Duplicate flag:** same phone, or within 100 m and 5 minutes of an active request. Flag only; never delay dispatch.

| Timer | Value |
|---|---|
| SOS countdown (client) | 5 s |
| Offer timeout | 30 s |
| Location stale | 30 s |
| Location update interval | 5 s |
| Hospital reply, then alert dispatcher | 60 s |
| Notification retries | 3 |
| Dashboard idle sign-out (not during a trip) | 30 min |
| Tracking link | expires when the trip closes |

All limits are configurable.

## 9. Requirements (every one must be met)

### Functional
- **REQ-ACC-01** Register a caller with name, unique phone number, OTP and emergency contact; reject a registered number or a wrong or expired OTP.
- **REQ-ACC-02** Pre-registered staff sign in with phone number and password; wrong passwords are rejected.
- **REQ-ACC-03** Restrict features and data by role; family see only what the tracking link shows.
- **REQ-ACC-04** Ask location consent; if refused, the caller places the pin manually.
- **REQ-ACC-05** A registered caller logs in with phone number and OTP.
- **REQ-SOS-01** Accept an SOS with location and type (accident or trauma, cardiac, breathing, pregnancy, other); type defaults to other; no request without location.
- **REQ-SOS-02** Allow SOS for another person with an optional family number.
- **REQ-SOS-03** Allow the pin to be placed or adjusted.
- **REQ-SOS-04** 5-second cancellable countdown; if cancelled, no request is created and no ambulance offered.
- **REQ-SOS-05** Allow cancellation before pickup, notify the driver and free the ambulance; reject after pickup.
- **REQ-SOS-06** Flag possible duplicate or false requests without delaying dispatch (same phone, or within 100 m and 5 minutes of an active request).
- **REQ-SOS-07** Offer a button that phones the dispatcher when the app cannot connect.
- **REQ-DIS-01** Offer to the available, unlocked ambulance with the shortest estimated travel time and location no older than 30 s.
- **REQ-DIS-02** Lock an offered ambulance; release on rejection, timeout, cancellation or trip closure.
- **REQ-DIS-03** Only the offered driver may respond, within the timeout; no going unavailable during a trip.
- **REQ-DIS-04** Move on after rejection or 30 s; do not re-offer automatically to that ambulance.
- **REQ-DIS-05** Reassign on breakdown before pickup; after pickup alert the dispatcher.
- **REQ-DIS-06** When all are busy, queue by priority (cardiac and breathing, then accident or trauma, pregnancy, other; oldest first) and alert the dispatcher.
- **REQ-DIS-07** Mark Unfulfilled only on a dispatcher's decision, with a reason.
- **REQ-TRK-01** Show caller and dispatcher live location and ETA to the patient.
- **REQ-TRK-02** Show dispatcher and selected hospital live location and ETA to the hospital.
- **REQ-TRK-03** Send an SMS tracking link after hospital confirmation, to the emergency contact or entered family number.
- **REQ-TRK-04** Mark a location old after 30 s and exclude that ambulance from new offers.
- **REQ-TRK-05** Give the driver navigation and the caller's phone number.
- **REQ-TRK-06** Driver updates status, adds patient details and family number, records Patient not found; only the assigned driver; only valid transitions.
- **REQ-TRK-07** Save updates during network loss, send on reconnection and alert the dispatcher.
- **REQ-TRK-08** Expire the tracking link when the trip closes.
- **REQ-TRK-09** Random, hard-to-guess link showing only location, ETA and destination.
- **REQ-HOS-01** Staff update their own hospital's beds and facilities, time-stamped; no negative counts.
- **REQ-HOS-02** Suggest by beds, required facility and travel time; exclude hospitals lacking either.
- **REQ-HOS-03** Show when each hospital's data was last updated.
- **REQ-HOS-04** Driver or paramedic confirms or changes the hospital; status becomes Going to hospital.
- **REQ-HOS-05** Hospital accepts or declines; a declining hospital is not suggested again for the request.
- **REQ-HOS-06** Alert the dispatcher if none is suitable or no reply in 60 s, without stopping the ambulance.
- **REQ-NOT-01** Push notification to the driver for a new request.
- **REQ-NOT-02** Notify the caller when an ambulance accepts or is changed.
- **REQ-NOT-03** Send the hospital a pre-arrival alert with type, patient details and ETA.
- **REQ-NOT-04** Retry a failed message up to 3 times, show remaining failures to the dispatcher, record each attempt.
- **REQ-DSP-01** Show active and waiting requests with status and priority.
- **REQ-DSP-02** Show ambulances on a map with status and location age.
- **REQ-DSP-03** Assign, reassign or change the hospital manually.
- **REQ-DSP-04** Enter phone requests, recording phone, type, location and dispatcher.
- **REQ-DSP-05** Verify or close false or duplicate requests; closing needs a reason.
- **REQ-DSP-06** Highlight overdue offers (30 s), hospital replies (60 s) and old locations (30 s).
- **REQ-AUD-01** Store requests, offers and trips with timestamps.
- **REQ-AUD-02** Log status changes, overrides, logins and patient-data access with actor, request, action, time and reason.
- **REQ-AUD-03** No editing or deleting of log entries through the application.
- **REQ-AUD-04** Authorised dispatchers can review logs.

### Non-functional (targets)
- **NFR-PERF-01** At least 95% of new requests reach a driver within 10 s when an ambulance is available.
- **NFR-PERF-02** Ambulance locations update every 5 s.
- **NFR-PERF-03** At least 95% of hospital suggestions appear within 3 s.
- **NFR-SEC-01** All internet traffic uses TLS.
- **NFR-SEC-02** Passwords stored hashed; OTPs expire.
- **NFR-SEC-03** Patient data encrypted at rest and shown only to users involved.
- **NFR-SEC-04** Dashboard sessions expire after 30 minutes idle, but not during an active trip.
- **NFR-REL-01** Availability at least 99.9%.
- **NFR-REL-02** One ambulance never holds two active requests.
- **NFR-REL-03** Active requests survive a server restart.
- **NFR-REL-04** Data backed up daily.
- **NFR-SCAL-01** Handle 100 simultaneous active requests.
- **NFR-SCAL-02** Add backend copies behind a load balancer without code changes.
- **NFR-USA-01** A registered caller completes an SOS in under 30 s.
- **NFR-USA-02** Critical states use text or icons as well as colour.
- **NFR-USA-03** English, Hindi and Marathi, large controls, high contrast, following WCAG.
- **NFR-USA-04** Errors are explained with a next step.
- **NFR-MNT-01** Backend modules separated by clear interfaces.
- **NFR-MNT-02** Time limits configurable without code changes.
- **NFR-MNT-03** Logs do not expose patient details.
- **NFR-MNT-04** Code and design documents under version control.

### Safety and other
- **SAF-01** A dispatcher can override any automatic assignment.
- **SAF-02** No request is dropped silently; every failure reaches the dispatcher.
- **SAF-03** Old or unavailable location and hospital data is shown as such.
- **SAF-04** The system does not diagnose or recommend treatment.
- **SAF-05** Verifying a suspected false request does not delay dispatch.
- **SAF-06** The phone fallback stays visible when the app cannot connect.
- **SAF-07** A hospital problem never stops a moving ambulance.
- **OTH-01** The design allows later connection with government emergency services.
- **OTH-02** Patient-data retention period is configurable.
- **OTH-03** Usability is evaluated with representative users using task success, time and SUS.

## 10. Prototype technology

React, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Leaflet with OpenStreetMap, lucide-react, Vitest. See `CLAUDE.md`. The intended full system (React Native apps, Node.js modular monolith, PostgreSQL, Redis) is described in our report and is not built here.

### Entities

| Entity | Main content |
|---|---|
| USER | Name, unique phone, password hash (staff), role, emergency contact, hospital (staff) |
| REQUEST | Caller, entering dispatcher, caller and family phone, type, priority, pickup location, status, creation time |
| AMBULANCE | Driver, vehicle number, state, last location, last update |
| OFFER | Request, ambulance, sent time, response |
| TRIP | Request (unique), ambulance, hospital, patient details, closing time |
| HOSPITAL | Name, location, beds available, facilities, update time |
| HOSPITAL_ALERT | Request, hospital, sent time, response, response time |
| NOTIFICATION | Request, recipient, channel, attempts, delivery status, sent time |
| AUDIT_LOG | Actor, request, action, time, reason |

### API
| Method and path | Role | Purpose |
|---|---|---|
| `POST /auth/otp`, `POST /auth/verify` | Caller | OTP login and registration |
| `POST /auth/staff-login` | Staff | Phone and password |
| `POST /requests` | Caller, Dispatcher | Create request |
| `POST /requests/{id}/cancel` | Caller, Dispatcher | Cancel before pickup |
| `PUT /ambulances/me/availability` | Driver | Set availability |
| `POST /offers/{id}/response` | Driver | Accept or reject |
| `POST /trips/{id}/status` | Driver | Next lifecycle status |
| `GET /trips/{id}/hospitals` | Driver | Suggestions |
| `POST /trips/{id}/hospital` | Driver, Dispatcher | Confirm or change |
| `POST /alerts/{id}/response` | Hospital | Accept or decline |
| `PUT /hospitals/me/capacity` | Hospital | Beds and facilities |
| `POST /requests/{id}/assign` | Dispatcher | Manual assignment |
| `POST /requests/{id}/close` | Dispatcher | Close with reason |
| `GET /audit` | Dispatcher | Review logs |
| `GET /track/{token}` | Family | Location, ETA, destination |

## 11. Visual design and accessibility

Colours: emergency `#B3261E`, primary `#1F5FBF`, success `#1B7F3B`, warning `#8A5A00`, text `#0B2545`. Sans-serif with Devanagari support, body at least 16 px, critical labels 20 px or more, controls at least 48x48 dp with 8 dp spacing. Never rely on colour alone: add icon or text. WCAG 2.2 AA. One primary action per screen. Language (English, Hindi, Marathi) is chosen on the first screen and every visible string is translated, including staff screens. No developer wording, demo accounts or placeholder numbers on screen.

Errors show a plain message and a next action:

| Situation | Message | Next action |
|---|---|---|
| Wrong or expired OTP | "That code is wrong or has expired." | Re-enter or send a new code |
| Location refused | "We can't see your location." | Place the pin |
| GPS inaccurate | "Your location may be off." | Adjust pin |
| No internet | "No connection. You can still call for help." | Call dispatcher |
| No ambulance free | "All ambulances are busy. You are in the queue and the dispatcher has been alerted." | Keep screen open; call dispatcher |
| Ambulance changed | "Your ambulance was changed. A new one is on the way." | View new ETA |
| Late driver response | "This offer has expired." | Return to availability |
| Negative bed count | "Beds can't be below zero." | Stepper stops at 0 |
| Old hospital data | "Updated 45 min ago" in amber | Choice still allowed |
| Old location | "Last seen 40 s ago" | Dispatcher can call driver |

## 12. Build order

See `PROMPT.md`.

## 13. Acceptance checks

- In the prototype, a registered caller raises an SOS with two taps plus the countdown, with no typing.
- Cancel during the countdown creates nothing.
- An unanswered offer moves on after 30 s and is not re-offered to that ambulance.
- The ambulance can go to hospital and hand over while the hospital has not replied.
- Cancel before pickup frees the ambulance; after pickup it is refused and the dispatcher is alerted.
- For "Someone else", no SMS goes to the requester's emergency contact.
- The family page shows only location, ETA and destination, and stops working when the trip closes.
- No screen shows raw enum values or untranslated text.

Report which checks you ran and their results.
