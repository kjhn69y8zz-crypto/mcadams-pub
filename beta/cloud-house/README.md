# Private-house v2 — staged integration (not active)
The existing demo, voice endpoint and production Ledger remain separate. These files form the first implementation of the shared-house Firebase data layer. The rules file is **a standalone emulator fixture**, NOT a production replacement. It would deny existing app collections if deployed by itself.

## Included
- Same Firebase Authentication project; verified email, password reset and registration support.
- Atomic new-house/profile creation and single-use, email-bound, expiring invitations.
- One house per account during the initial pilot, durable UID identities, explicit membership reads, administrator-only settings and approvals.
- Canonical game IDs, synchronized activity records, challenges, nominations and text memories; private petitions only readable by the sender and that house's administrator.
- Firestore subscriptions and client validation helpers.

## Release gates
1. Run the Firestore emulator security test suite with the provided standalone rules. Confirm rules compile, authenticated cross-house access is denied, role elevation and replay are denied, and valid create/redeem/submit/review flows succeed. Add multi-device, expiry, unverified account, challenge and nomination tests before release.
2. Inspect the *deployed* production rules and merge only the new v2 match blocks/functions, preserving existing policies. Never deploy this file as production rules. Review production data retention, backup, billing and privacy; use an isolated pilot house.
3. Connect the beta UI to the new client and replace the synthetic/locally stored state and hardcoded demo date with live data (UID-backed names, actual dates/timezone, subscriber-driven views and acknowledged writes). Do not claim that shared cloud data is live until this is verified.
4. Review legacy McAdams roster and authoritative registered names. Map existing memberships and approved records explicitly; do not import example logs or silently recalculate historical standings. Family accounts and guardian permissions for minors must be provisioned deliberately.
5. Switch Seamus from its owner-only cloud voice pilot to approved member authorization, retain quotas and validate final read-back and confirmation on actual iPhone and desktop. Keep the demo read-only while migration is tested.
6. Add trophies/recognition from approved records, individual competitions and custom awards, nomination review, sharing controls and a real invited member experience; test on both platforms.
7. Obtain release approval, preserve previous links, and publish the new version only once the tests pass.

## Emulator test
Install dev dependencies in an isolated test environment: `firebase`, `firebase-tools`, `@firebase/rules-unit-testing`. Run using a local Firestore emulator with project ID `demo-blarney-private-houses`: `node --test security.test.mjs` (the test environment connects using FIRESTORE_EMULATOR_HOST). This suite has been staged, not executed against the emulator yet. Do not run these tests against the live project.
