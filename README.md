# English Classroom

An interactive virtual classroom where students practice English through
games and activities. Students turn around a classroom (front, right,
back, left walls) and can look down at their desk, tapping hotspots to
open activities. Teachers will be able to add new games and notes to
those hotspots. Parents check in through a toggle in Settings — no
separate account needed.

## Status: scaffold done, ready for content + Firebase wiring

What's built:

- **5 scenes, one loop** — Front wall (whiteboard), Right wall, Back
  wall, Left wall form a loop you turn through with the left/right
  arrows or a swipe. From the front wall, an arrow/swipe down reveals
  the Desk scene; swipe/arrow up returns to the front wall.
- **Whiteboard** — a real whiteboard (not a chalkboard): light
  background, handwritten-style lesson info (date, title, agenda) in a
  handwriting font, and only a couple of hotspots since the board is
  meant to look like the teacher's actual working space.
- **Fun hotspot: the clock** — click the wall clock and it winds up
  fast, flies off the wall, and resets a couple seconds later (then
  opens a "what time is it" activity). Respects
  `prefers-reduced-motion` by skipping straight to the activity.
- **Hotspot system** — reusable component that either pops a modal
  (`type: "popup"`) or navigates to a route (`type: "link"`), plus the
  special `"clock"` type. Content for each scene lives in
  `src/data/classroomContent.js` as a placeholder for what will come
  from Firestore.
- **Auth context** — `src/context/AuthContext.jsx` handles student/teacher
  login and the parent-mode toggle. Runs in a demo mode (no real login)
  until Firebase keys are added, so the UI is fully clickable today.
- **Parent access** — Settings has a "Parent View" switch. First time,
  it asks a parent to set a family PIN; after that, entering the PIN
  unlocks a Parent Dashboard route. This is UI-only right now — see
  "Before shipping" below for what needs to move server-side.
- **Mobile-first responsive design** — CSS variables in
  `src/styles/tokens.css`, `clamp()`-based type scale, 44px minimum tap
  targets, `100dvh` layouts, and touch swipe gestures for navigation.

## Project structure

```
src/
  context/AuthContext.jsx        Auth + parent-mode state
  routes/ProtectedRoute.jsx      Redirects to /login if signed out
  scenes/
    Login/                       Sign-in screen
    Classroom/
      ClassroomLayout.jsx        Shell: top bar, arrows, swipe, transitions
      WhiteboardScene.jsx        Front wall (route: /classroom)
      RightWallScene.jsx         /classroom/right
      BackWallScene.jsx          /classroom/back
      LeftWallScene.jsx          /classroom/left
      DeskScene.jsx              /classroom/desk (down from front)
    Settings/                    Parent-mode toggle, logout
    ParentDashboard/             Placeholder progress view
  components/
    Hotspot.jsx                  Interactive circle on a scene
    ClockHotspot.jsx             The wind-up/fly-off/reset clock
    Modal.jsx                    Popup used by hotspots
    NavArrow.jsx                 Look left/right/up/down control
    TopBar.jsx                   Persistent header
  data/classroomContent.js       Placeholder hotspot/activity data
  styles/tokens.css              Design tokens (colors, type, spacing)
  firebase.js                    Firebase init (reads from env vars)
```

## Navigation model

```
        [Back wall]
             |
[Left] — [Front/Whiteboard] — [Right]
     (loops around back to Left)
             |
          [Desk]   (down from Front only)
```

Left/right arrows (or swiping left/right) cycle through the four walls
in a loop. The down arrow (or swipe up on mobile) only appears on the
front wall and reveals the desk; swiping down/pressing the up arrow on
the desk returns to the front wall.

## Running locally

```bash
npm install
npm run dev
```

The app works immediately in **demo mode** — no Firebase project needed
yet. Any email/password logs you in as a student; include "teacher" in
the email (e.g. `teacher@test.com`) to see the teacher role.

## Connecting Firebase

1. Create a Firebase project, add a Web app, enable **Authentication**
   (Email/Password to start) and **Firestore**.
2. Copy `.env.example` to `.env.local` and fill in the values from
   Project settings > General > Your apps.
3. Restart `npm run dev` — the app will detect real config and switch
   out of demo mode automatically (see `isFirebaseConfigured` in
   `src/firebase.js`).
4. Add the same env vars in Netlify: Site settings > Environment
   variables, using the same `VITE_FIREBASE_*` names.

Suggested Firestore shape (mirrors `classroomContent.js` so swapping the
placeholder for a live query is a small change):

```
users/{uid}            { role: "student" | "teacher", displayName, classroomId, parentPinHash }
classrooms/{id}         { name, teacherId }
classrooms/{id}/hotspots/{id}   { scene, x, y, label, type, activity, icon? }
```

## Setting up your site-admin account

The "Edit board area" tool (drawing the zones where teachers can place
text/images) is restricted to a site-admin flag, not the teacher role
itself - otherwise any teacher could redraw the shared board areas for
everyone. To grant yourself access:

1. Firebase console → Firestore Database → `users` collection
2. Find your own user document (matches your account's uid - check
   Authentication → Users to find it if needed)
3. Add a field: `isSiteAdmin` (boolean) → `true`
4. Refresh the app - "Edit board area" should now appear on the
   whiteboard/right wall in Edit Mode

This is a manual, console-only action by design - there's no in-app way
to grant this to yourself or anyone else.

## Deploying to Netlify

`netlify.toml` is already set up (`npm run build`, publishes `dist/`,
and redirects all paths to `index.html` so client-side routes like
`/classroom/left` don't 404 on refresh). Connect the GitHub repo in
Netlify and it should build with no extra config beyond the env vars
above.

## Planned (deliberately deferred, not forgotten)

- **More game templates** — Matching Pairs is built end-to-end (builder →
  shared library → clone → attach to a hotspot → play). The content/template
  split (`contentSets` hold reusable term/definition data, `games` wrap
  them with a template type) means adding Quiz, Flashcards, etc. later
  reuses the same content sets without re-entering data - each new
  template just needs its own builder tweaks + player component.
- **Live RSS feed on the back-wall computer** — the computer hotspot is
  static platform content for now (see `src/components/ComputerHotspot.jsx`).
  A real news/current-events feed needs a Cloud Function to fetch RSS
  server-side (browsers block cross-origin XML requests), so it's its
  own follow-up, not a quick add.
- **Images in games** — content sets are text-only (term/definition)
  right now; Wordwall-style image support would need Firebase Storage
  wiring, not just a schema change.

## Before shipping (rough edges from the current build)

- **Bump `firebase-functions`** — `functions/package.json` is on an
  older version; `npm install --save firebase-functions@latest` inside
  `functions/` before the next deploy, but check the callable-function
  syntax still matches (Firebase warns of breaking changes).
- **Node engine drift** — keep `functions/package.json`'s `engines.node`
  current as Google deprecates old runtimes (was bumped 20 → 22 already).
- **Student roster view** — a teacher can't yet see which students have
  joined a given class from inside the app (only via the Firestore
  console).
- **Most hotspots are still "note" kind** — "game" hotspots need a game
  attached from the library via Edit Mode, or they just show a prompt
  to attach one.
- **Hotspot placement is click-anywhere** — works, but the fancier
  drag-a-widget-from-a-sidebar toolbox experience hasn't been built yet;
  the add/edit form is functional but basic.
- **No moderation on the shared game library** — any teacher's saved
  game is immediately visible/usable by every other teacher, with no
  reporting/flagging mechanism yet. Fine at small scale, worth revisiting
  before wider rollout.
- **Scene zones are global, not per-classroom** — the "allowed board
  area" for text/images (front wall, right wall) is one shared config
  for the whole app (`sceneZones/{scene}` in Firestore), since every
  classroom currently uses the same background images. Only an account
  with `isSiteAdmin: true` on its Firestore user doc can redraw these
  (regular teachers can't) - see "Setting up your site-admin account"
  below.
- **Zone clamping uses a bounding envelope, not exact shapes** — dragging
  or resizing a text/image box is constrained to the combined rectangle
  covering all zones on that scene, not each zone's exact boundaries.
  Fine for one or two simple rectangles (today's setup); could let an
  item drift into a gap between oddly-arranged, non-overlapping zones.
- **Firebase Storage needs enabling** — board-item images need Storage
  turned on in the Firebase console (Build > Storage > Get started) and
  `storage.rules` deployed (`firebase deploy --only storage`) before
  uploads will work.
