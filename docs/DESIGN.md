# Screen design guide

## Look
Calm, clear, high contrast. White cards on `#F4F7FB`. Text `#0B2545`. Red `#B3261E` only for SOS, critical and cancel. Blue `#1F5FBF` for actions and the ambulance. Green `#1B7F3B` success. Amber `#8A5A00` waiting or old data. Inter with Noto Sans Devanagari. Rounded 12 px, soft shadow, 8 px spacing grid, controls 48 px or more. Icon plus text for every status. No gradients, no decorative art, no developer text.

## Layout shells
- **Phone (caller, driver):** 390 px column, centred on desktop. Top bar with title and language. Main action fixed near the bottom. Bottom bar: caller Home, Track, Profile; driver Trip, Availability.
- **Dispatcher:** narrow left rail (Command view, Phone request, Logs), full-height workspace.
- **Hospital:** top bar with hospital name and two tabs.
- **Family:** single phone page, no navigation.

## Screens
| ID | Layout, top to bottom |
|---|---|
| C-01 | Ambulance mark, "Smart Ambulance", three large language buttons, Continue |
| C-02 | Name, phone, emergency contact, Send code; 6-digit code boxes; Verify. "Call dispatcher" link |
| C-03 | Location chip; one very large round red SOS button in the centre; Call dispatcher button below |
| C-04 | "Myself / Someone else" toggle; family number only for Someone else; map with draggable pin and nudge arrows; five type chips with icons (Other preselected); full-width Send |
| C-05 | Full screen; large ring counting 5 to 1; "Sending in 3..."; large Cancel |
| C-06 | Map on top half with ambulance and pickup markers; sheet with ETA in large type, vehicle number, driver name, call button, status stepper, Cancel request |
| C-07 | Dialog "Cancel this request?" with Keep request (default) and Cancel request |
| D-01 | Large Available switch, vehicle number, location status; disabled with a reason during a trip |
| D-02 | Full screen; type, distance, ETA, 30 s ring; large Accept, smaller Reject |
| D-03 | Route map; pickup or hospital address; call caller; stepper; one large Next step button |
| D-04 | Name, age, short note, family number, all optional; Skip and Save; Patient not found |
| D-05 | Hospital cards: name, travel time, free beds, facility, "updated 4 min ago"; Confirm |
| W-01 | Count strip; left: queue table by priority then age with numbered rows; right: live map with the same numbers; alerts strip on top showing at most three, with "view all" |
| W-02 | Side panel over W-01: status, timeline, ambulance, hospital; Assign, Reassign, Change hospital, Verify, Close with reason |
| W-03 | Phone number, five type chips, map pin, Create request |
| W-04 | Filters (request, actor, action, date) and a read-only table |
| H-01 | Alert cards: type, patient details, ambulance, ETA, reply countdown, Accept and Decline; new card pinned, sound toggle |
| H-02 | Bed steppers, facility switches, last updated time |
| F-01 | Map, ETA, destination hospital, status stepper; no patient data |

## Every screen needs
Empty, loading and error states where they can happen, using the messages in PROJECT_SPEC.
