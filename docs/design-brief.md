# Roletrail technical specification

## Product

Roletrail helps a job seeker keep a thoughtful record of opportunities, conversations, and next steps. It is intended for an individual managing a search, rather than a recruiting team or job marketplace.

## Main flow

1. Open Applications to scan saved roles and their stages. Open Follow-ups to review overdue and upcoming reminders.
2. Save a listing with a role, company, location, salary range, and source link.
3. Move the role through Saved, Applied, Interview, Offer, or Closed.
4. Search or filter the list when the pipeline grows.
5. Keep a private note on a role so a follow-up or preparation detail is not lost.
6. Compare the saved role text with a personal skill list and review the terms behind the match score.

## Interface design

Use system typography, a white work area, a light gray navigation rail, and a rust accent for the primary action. Keep search, stage filtering, and sorting above the application list. Display stages as text controls, and pair overdue dates with a text label. See [the design notes](../DESIGN.md).

## Responsive behavior

- Desktop: use a navigation rail and a compact list with separate columns for stage, follow-up, and skill match.
- Tablet: adapt navigation to the available width and keep list controls accessible.
- Mobile: move navigation above the workspace and wrap listing controls under the title.

## Interface states

- Demo workspace with sample records and browser-local changes.
- Sign-in and account creation when Firebase is configured.
- Empty pipeline, filtered empty state, and validation errors.
- Loading and Firebase error states.
- Add-role and note dialogs.

## Acceptance checks

- Give the desktop layout a navigation rail, keep the rail compact on tablets, and hide it on phones. The add button, row actions, profile editor, and insights must still be reachable on phones.
- Save a role, edit its listing details, change its stage, and remove it. Search by role, company, or location and filter by application stage.
- Save a private note and a follow-up date. Follow-ups shows overdue reminders and dates through the next seven days for open roles.
- Review the matched and missing terms in the skill dialog. Update the profile and check that the score recalculates.
- In demo mode, reload and check that changes are preserved in the same browser.
- With Firebase configured, register with email and password, sign out, and sign back in. Verify that another account starts with its own role list. Test Google sign-in separately when the provider is enabled.
- Use the production build on phone, tablet, and desktop widths. Check for horizontal overflow and browser console errors.
