# Paste this into Claude Code

Read CLAUDE.md, then docs/PROJECT_SPEC.md, docs/DESIGN.md and docs/SAMPLE_DATA.md completely.

Design and build the clickable prototype from scratch in this folder.

First reply with a short plan: folder structure, state model and the order of screens. Then continue without waiting.

**Phase 1: foundation.** Vite project, Tailwind tokens, shells, shared components (button, chip, stepper, countdown ring, map, dialog, status badge), i18n, domain rules with unit tests, shared store, sample data, and a start page marked "Demo menu" with a link to each role and "Reset demo".

**Phase 2: caller and family.** C-01 to C-07 and F-01. Stop here, tell me how to run it, and list what to click. Wait for my feedback.

**Phase 3: driver.** D-01 to D-05.

**Phase 4: dispatcher and hospital.** W-01 to W-04, H-01, H-02.

**Phase 5: polish and verify.** Run the checks in section 13 of the spec and report pass or fail. Check all three languages. Save screenshots as docs/screenshots/c01.png ... h02.png (caller, driver, family at 390 px; staff at 1440 px). Write a README with run steps and a 5-minute demo script.

Design quality matters: follow DESIGN.md closely, keep every screen uncluttered with one clear main action, and check your own screenshots before showing me.
