# QuitSage (Android rebuild)

Expo app, package `com.stellaforgestudios.quitsage`. Typechecks clean (`npx tsc --noEmit`, 2026-12-22).
Built from scratch because the iPhone app's Emergent source could not be found.

Done: onboarding, home (days, not smoked, money saved), Sage chat (consent screen first), craving journal with top trigger, custom rewards, delete account/data.
Data is stored on the phone only.

Not done yet (needs decisions or access):
- Sage uses built-in replies until `EXPO_PUBLIC_COACH_URL` points at a real AI endpoint (the old server https://quitwise-4.emergent.host has no known chat route).
- Google sign-in: not added. Data is local, so no sign-in is needed. The Play data-safety form must match this.
- Weekly notes from Sage, health timeline: not added.
- Needs: EAS project + build (npx eas-cli build -p android), Play Console app "QuitSage", listing (use app-store-listing.md), closed test with 12 testers for 14 days.
