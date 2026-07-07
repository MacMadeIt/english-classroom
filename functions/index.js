const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const crypto = require("crypto");

initializeApp();
const db = getFirestore();

// Excludes visually ambiguous characters (0/O, 1/I/L) since these codes
// get read off a screen and typed back in by hand.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(length = 6) {
  let code = "";
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "You must be signed in.");
  }
  return request.auth.uid;
}

async function requireRole(uid, role) {
  const snap = await db.doc(`users/${uid}`).get();
  if (!snap.exists) throw new HttpsError("failed-precondition", "User profile not found.");
  const data = snap.data();
  if (data.role !== role) {
    throw new HttpsError("permission-denied", `This action requires the "${role}" role.`);
  }
  return data;
}

// --- Classrooms & class codes -----------------------------------------

exports.createClassroom = onCall(async (request) => {
  const uid = requireAuth(request);
  const teacher = await requireRole(uid, "teacher");
  const name = (request.data?.name || "").trim();
  if (!name) throw new HttpsError("invalid-argument", "A class name is required.");

  const classroomRef = db.collection("classrooms").doc();

  // Small retry loop: astronomically unlikely to collide, but a
  // transaction.create() fails clean if it ever does, so just try again
  // with a fresh code rather than trusting a single attempt.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const codeRef = db.collection("classCodes").doc(code);
    try {
      await db.runTransaction(async (tx) => {
        tx.create(codeRef, { classroomId: classroomRef.id });
        tx.set(classroomRef, {
          name,
          teacherId: uid,
          orgId: teacher.orgId || null,
          classCode: code,
          classCodeActive: true,
          createdAt: FieldValue.serverTimestamp(),
        });
      });
      return { classroomId: classroomRef.id, classCode: code };
    } catch (err) {
      if (attempt === 4) throw new HttpsError("internal", "Could not generate a class code, try again.");
      // else: code collision (rare) - loop and try another code
    }
  }
});

exports.regenerateClassCode = onCall(async (request) => {
  const uid = requireAuth(request);
  const classroomId = request.data?.classroomId;
  if (!classroomId) throw new HttpsError("invalid-argument", "classroomId is required.");

  const classroomRef = db.doc(`classrooms/${classroomId}`);
  const classroomSnap = await classroomRef.get();
  if (!classroomSnap.exists) throw new HttpsError("not-found", "Classroom not found.");
  const classroom = classroomSnap.data();
  if (classroom.teacherId !== uid) {
    throw new HttpsError("permission-denied", "You don't own this classroom.");
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const newCodeRef = db.collection("classCodes").doc(code);
    try {
      await db.runTransaction(async (tx) => {
        tx.create(newCodeRef, { classroomId });
        tx.delete(db.doc(`classCodes/${classroom.classCode}`));
        tx.update(classroomRef, { classCode: code });
      });
      return { classCode: code };
    } catch (err) {
      if (attempt === 4) throw new HttpsError("internal", "Could not generate a class code, try again.");
    }
  }
});

exports.joinClassroomByCode = onCall(async (request) => {
  const uid = requireAuth(request);
  await requireRole(uid, "student");
  const code = (request.data?.code || "").trim().toUpperCase();
  if (!code) throw new HttpsError("invalid-argument", "A class code is required.");

  const codeSnap = await db.doc(`classCodes/${code}`).get();
  if (!codeSnap.exists) throw new HttpsError("not-found", "That class code wasn't found.");

  const classroomId = codeSnap.data().classroomId;
  const classroomSnap = await db.doc(`classrooms/${classroomId}`).get();
  if (!classroomSnap.exists || classroomSnap.data().classCodeActive === false) {
    throw new HttpsError("not-found", "That class code is no longer active.");
  }

  await db.doc(`users/${uid}`).update({
    classroomIds: FieldValue.arrayUnion(classroomId),
  });

  return { classroomId, className: classroomSnap.data().name };
});

// --- Schools & org invites ----------------------------------------------

exports.createOrganization = onCall(async (request) => {
  const uid = requireAuth(request);
  await requireRole(uid, "school_admin");
  const { name, website, contactEmail } = request.data || {};
  if (!name) throw new HttpsError("invalid-argument", "A school name is required.");

  const orgRef = db.collection("organizations").doc();

  await db.runTransaction(async (tx) => {
    tx.set(orgRef, {
      name,
      website: website || null,
      contactEmail: contactEmail || null,
      verificationStatus: "pending",
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.update(db.doc(`users/${uid}`), { orgId: orgRef.id });
  });

  return { orgId: orgRef.id };
});

exports.createOrgInviteCode = onCall(async (request) => {
  const uid = requireAuth(request);
  const admin = await requireRole(uid, "school_admin");
  if (!admin.orgId) throw new HttpsError("failed-precondition", "Create your school profile first.");

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const codeRef = db.collection("orgInviteCodes").doc(code);
    try {
      await codeRef.create({ orgId: admin.orgId });
      return { code };
    } catch (err) {
      if (attempt === 4) throw new HttpsError("internal", "Could not generate an invite code, try again.");
    }
  }
});

exports.redeemOrgInviteCode = onCall(async (request) => {
  const uid = requireAuth(request);
  await requireRole(uid, "teacher");
  const code = (request.data?.code || "").trim().toUpperCase();
  if (!code) throw new HttpsError("invalid-argument", "An invite code is required.");

  const codeSnap = await db.doc(`orgInviteCodes/${code}`).get();
  if (!codeSnap.exists) throw new HttpsError("not-found", "That invite code wasn't found.");

  const orgId = codeSnap.data().orgId;
  const orgSnap = await db.doc(`organizations/${orgId}`).get();
  if (!orgSnap.exists) throw new HttpsError("not-found", "That school couldn't be found.");

  await db.doc(`users/${uid}`).update({ orgId });

  return { orgId, orgName: orgSnap.data().name };
});

// --- Parent PIN (hashed server-side; never exposed to the client) -------

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(pin), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPinHash(pin, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const check = crypto.scryptSync(String(pin), salt, 64).toString("hex");
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(check, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

exports.setParentPin = onCall(async (request) => {
  const uid = requireAuth(request);
  const pin = String(request.data?.pin || "");
  if (!/^\d{4,6}$/.test(pin)) {
    throw new HttpsError("invalid-argument", "PIN must be 4-6 digits.");
  }
  await db.doc(`users/${uid}`).update({ parentPinHash: hashPin(pin) });
  return { success: true };
});

exports.verifyParentPin = onCall(async (request) => {
  const uid = requireAuth(request);
  const pin = String(request.data?.pin || "");
  const snap = await db.doc(`users/${uid}`).get();
  const stored = snap.exists ? snap.data().parentPinHash : null;
  if (!stored) throw new HttpsError("failed-precondition", "No parent PIN has been set yet.");
  return { valid: verifyPinHash(pin, stored) };
});
