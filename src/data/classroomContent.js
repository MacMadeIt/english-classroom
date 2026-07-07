// Placeholder classroom content.
//
// This stands in for data that will eventually live in Firestore, added
// by teachers through a "Create a game" flow (not built yet). Each
// hotspot lives on a scene and is one of three types:
//   - "popup": opens a modal with an activity/note
//   - "link":  navigates to another route
//   - "clock": the fun wall-clock easter egg (see ClockHotspot)
//
// Shape mirrors the future Firestore documents 1:1 so swapping this file
// for a live `onSnapshot` query later is a drop-in change:
//
// classrooms/{classroomId}/hotspots/{hotspotId} = {
//   scene, x, y, label, type, activity, icon?, createdBy, ...
// }

// The four walls, in the order you turn through them (a loop — turning
// "right" enough times from front brings you back to front).
export const wallOrder = ["front", "right", "back", "left"];

export const hotspots = {
  front: [
    {
      // TUNE ME: x/y (% position) and size (px diameter) should line up
      // exactly with wherever the clock is drawn in front.png.
      id: "front-clock",
      x: 14,
      y: 20,
      size: 64,
      label: "Wind the clock",
      type: "clock",
      activity: {
        title: "What Time Is It?",
        kind: "game",
        description:
          "The clock ran off with the hour! Set the hands to match the time you hear.",
      },
    },
    {
      id: "front-announcements",
      x: 88,
      y: 16,
      label: "Announcements",
      type: "popup",
      activity: {
        title: "Today's Announcements",
        kind: "note",
        description: "Ms. Rivera posted: Quiz on irregular verbs Friday!",
      },
    },
  ],
  right: [
    {
      id: "right-listening",
      x: 35,
      y: 42,
      label: "Listening Station",
      type: "popup",
      activity: {
        title: "Listening Station",
        kind: "game",
        description: "Listen to the short clip, then choose what happened.",
      },
    },
    {
      id: "right-speaking",
      x: 72,
      y: 55,
      label: "Speaking Practice",
      type: "popup",
      activity: {
        title: "Speaking Practice",
        kind: "game",
        description: "Record yourself reading the sentence out loud.",
      },
    },
  ],
  back: [
    {
      id: "back-rules",
      x: 28,
      y: 35,
      label: "Classroom Rules",
      type: "popup",
      activity: {
        title: "Classroom Rules",
        kind: "note",
        description:
          "1. Be kind. 2. Try your best. 3. Mistakes help you learn. 4. Have fun!",
      },
    },
    {
      id: "back-wordwall",
      x: 68,
      y: 50,
      label: "Word Wall",
      type: "popup",
      activity: {
        title: "Word Wall",
        kind: "game",
        description: "Match this week's vocabulary words to their meanings.",
      },
    },
  ],
  left: [
    {
      id: "left-bookshelf",
      x: 30,
      y: 45,
      label: "Reading Corner",
      type: "popup",
      activity: {
        title: "Reading Corner",
        kind: "game",
        description: "Pick a short story and answer three questions about it.",
      },
    },
    {
      id: "left-poster",
      x: 70,
      y: 25,
      label: "Word of the Day",
      type: "popup",
      activity: {
        title: "Word of the Day",
        kind: "note",
        description: '"Curious" — wanting to learn or know more about something.',
      },
    },
  ],
  desk: [
    {
      id: "desk-notebook",
      x: 32,
      y: 55,
      label: "My Notebook",
      icon: "book-open",
      type: "popup",
      activity: {
        title: "My Notebook",
        kind: "game",
        description: "Write two sentences about your weekend in English.",
      },
    },
    {
      id: "desk-worksheet",
      x: 62,
      y: 40,
      label: "Today's Worksheet",
      icon: "clipboard-list",
      type: "popup",
      activity: {
        title: "Today's Worksheet",
        kind: "game",
        description: "Fill in the blanks using the words in the word bank.",
      },
    },
    {
      id: "desk-pencilcase",
      x: 80,
      y: 65,
      label: "Pencil Case",
      icon: "pencil",
      type: "popup",
      activity: {
        title: "Pencil Case",
        kind: "note",
        description: "Three sharpened pencils and one strawberry-shaped eraser.",
      },
    },
  ],
};
