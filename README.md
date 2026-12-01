# Roletrail

Roletrail is a job search workspace for saving job listings, understanding how they fit a candidate's skills, and tracking every application from first review to final decision.

[Open Roletrail on Vercel](https://roletrail-one.vercel.app)

## Product direction

The app is designed for people applying to multiple roles at once. It brings saved listings, a clear match breakdown, follow-up dates, and application stages into one focused workspace. The design brief is in [`docs/design-brief.md`](docs/design-brief.md).

The interface will use a restrained editorial style: warm neutral surfaces, deep ink text, one vivid accent color, compact data views, and typography-led hierarchy. Layouts will be designed for desktop, tablet, and mobile rather than scaled down from one screen.

## Core features

- Create an account and sign in with email and password or Google using Firebase Authentication.
- Save a job with its title, company, location, source link, and salary range.
- Update saved role details as an application progresses.
- Compare the saved role description with a personal skill list and inspect the phrase-level overlap.
- Track applications through saved, applied, interview, offer, and closed stages.
- Add private notes and follow-up dates to an application.
- Sort roles by the next follow-up or company name. Closed roles and roles without a follow-up appear at the end of the follow-up view.
- Search and filter saved jobs by application stage.
- View an overview of application activity and upcoming follow-ups.
- Review overdue and upcoming follow-ups in separate groups in Follow-ups. Open a role to reschedule or clear its reminder while keeping the note.
- Keep each user's application data private to that account with Firestore rules.
- Try the demo workspace without an account; demo changes stay in the current browser.

## Technology

- React
- Vite
- Firebase Authentication
- Cloud Firestore
- CSS

## Data model

Each signed-in user owns a profile document and a collection of job documents. A job record contains its listing details, saved description, application stage, notes, follow-up date, and timestamps. Skill overlap is derived from the saved description and profile at runtime, so changing skills does not leave old scores behind. Firestore access rules restrict reads and writes to the authenticated owner.

## Match score

The score measures phrase overlap. Roletrail normalizes case and accents, then checks each saved profile skill as a whole phrase in the role title and description. The score is the percentage of profile skills found in that text. The detail view shows which terms matched and which were not mentioned.

## Local development

1. Install Node.js 24.12 or newer. If you use nvm, run `nvm use`.
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local` and add the Firebase web app configuration. Without these values, the app opens in demo mode.
4. Enable Email/Password and Google providers in Firebase Authentication.
5. Create a Cloud Firestore database and deploy [`firestore.rules`](firestore.rules) with `firebase deploy --only firestore:rules`.
6. Run `npm run dev`.

## Local Firebase testing

Install the Firebase CLI and Java 21. In one terminal, start the Authentication and Firestore emulators.

```sh
firebase emulators:start --only auth,firestore --project demo-roletrail
```

In another terminal, start Vite in emulator mode.

```sh
npm run dev -- --mode emulator
```

Use two test accounts to check that each sees its own roles and profile. Google sign-in uses the Authentication emulator’s test provider.

## Project checks

Run `npm test` for the skill-matching tests and `npm run build` to produce the deployable site. Run `npm run preview` to check that build locally.

## Design and project brief

The interface follows the product and visual brief in [`docs/design-brief.md`](docs/design-brief.md). No external Figma file was supplied for this project.

## Deployment on Vercel

1. Import the GitHub repository into Vercel and select the Vite framework preset.
2. Set the Firebase web app variables from [.env.example](.env.example) in Vercel’s production environment. The build command is `npm run build` and the output directory is `dist`.
3. Enable Email/Password and Google in Firebase Authentication. Add the Vercel hostname to the authorized domains list.
4. Deploy [the Firestore rules](firestore.rules) to the same Firebase project and redeploy Vercel after any environment variable changes.
5. On the live site, verify sign-in and save a role with each of two test accounts.
