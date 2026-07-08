// Static for now - this is intentionally NOT a Firestore-backed hotspot
// like teacher-created ones. It's standard content every classroom gets,
// not something a teacher can add/remove/edit - only reposition-able by
// a site admin (applies everywhere at once) and hide-able per classroom
// by that classroom's own teacher.
export const COMPUTER_ACTIVITIES = [
  { title: "Typing Practice", description: "Coming soon." },
  { title: "Word Search Puzzle", description: "Coming soon." },
  { title: "Grammar Quiz", description: "Coming soon." },
  { title: "Vocabulary Flashcards", description: "Coming soon." },
];
