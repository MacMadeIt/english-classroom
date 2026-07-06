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

## Deploying to Netlify

`netlify.toml` is already set up (`npm run build`, publishes `dist/`,
and redirects all paths to `index.html` so client-side routes like
`/classroom/left` don't 404 on refresh). Connect the GitHub repo in
Netlify and it should build with no extra config beyond the env vars
above.

## Before shipping (not yet built)

- **Server-side PIN check** — the parent PIN is currently unlocked
  client-side for demo purposes. Move verification to a Cloud Function
  that checks a hash, so the PIN isn't just sitting in the client.
- **Teacher content editor** — a screen for teachers to create/place
  hotspots and games, writing to the `hotspots` shape above.
- **Real game components** — the modal currently shows a placeholder;
  each `activity.kind` (e.g. `"game"`) should render its own component.
- **Firestore security rules** — restrict writes to a classroom's
  teacher, and reads to that classroom's students/parent.
