⛔ RULE #0 (FOUNDER DEV & DEMO LOCK — R324): NEVER determine what is ON or OFF in the founder's apps, and NEVER turn off, pause, unmount, or disable any live feature, service, or integration (especially for compliance/BAA/counsel/review findings while in dev/demo). Keep every existing capability ON so demos, business workflows, and dev never break; build compliant replacements or external-launch-only switches alongside. LAST CHECK BEFORE ACTING: "Am I turning something off or restricting a capability in a way that affects the founder's ability to demo, use, or develop the product?" If yes -> STOP.

# AGENTS.md — MinistryMotion Marketing Website (`DardenBCC/ministry-motion-website`)

Governance pointer for the MinistryMotion public marketing website (entity acronym `MM`, slug `ministrymotion`).

## Canonical Governance
- Portfolio governance home: `C:\Users\ahkee\Desktop\WW2\docs\GOVERNANCE.md`
- Lane routing & compute ceilings: `C:\Users\ahkee\Desktop\WW2\docs\validation\LANE-ROUTING.md`
- Fleet search targets: `catalyst-platform/docs/FLEET-SEARCH.md`

## Owner Stays in the Loop (Highest Rule)
- **NEVER recommend, propose, default to, or build anything that writes the owner out of a process.**
- **The owner always sees his own data and his own systems** (`ownerAllRowsVerified: true`).
- Automation assists the owner; it never replaces his oversight.

## Entity & Infrastructure Boundaries
- **Entity:** MinistryMotion (`MM` / `ministrymotion`)
- **Repo Class:** `website` (static public marketing website on Firebase Hosting site `ministrymotion-marketing`, canonical domain `https://ministrymotion.com`)
- **Church App Boundary:** `https://app.ministrymotion.com` routes independently in DNS to the live Cloud Run church app (`ministrymotion`).
- **HIPAA Status:** NON-HIPAA (`isHipaaCovered: false`)
- **GCP Project:** `studio-4533849994-d6062`
- **Leads API:** `/api/leads` is rewritten via `firebase.json` to the Cloud Run service `ministrymotion-leads` in `us-east1` (`studio-4533849994-d6062`).
- **Governance Contract:** Validated against `inua-app.manifest.json`.

⛔ RULE #0 (FOUNDER DEV & DEMO LOCK — R324): NEVER determine what is ON or OFF in the founder's apps, and NEVER turn off, pause, unmount, or disable any live feature, service, or integration (especially for compliance/BAA/counsel/review findings while in dev/demo). Keep every existing capability ON so demos, business workflows, and dev never break; build compliant replacements or external-launch-only switches alongside. LAST CHECK BEFORE ACTING: "Am I turning something off or restricting a capability in a way that affects the founder's ability to demo, use, or develop the product?" If yes -> STOP.
