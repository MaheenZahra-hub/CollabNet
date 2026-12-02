import crypto from "crypto";
import { admin, db } from "../config/firebaseAdmin.js";
import { AppError } from "../utils/appError.js";

const COLLECTION = "careerRoadmaps";

function normalizeInputs({ skills = "", degreeYear = "", targetRole = "", source = "custom", skillLevel = "", careerDomain = "" }) {
  return {
    source: String(source || "custom").trim(),
    careerDomain: String(careerDomain || targetRole || "").trim(),
    targetRole: String(targetRole || "").trim(),
    skillLevel: String(skillLevel || "").trim().toLowerCase(),
    degreeYear: String(degreeYear || "").trim(),
    skills: String(skills || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .sort()
      .join(", "),
  };
}

export function computeRoadmapInputHash(rawInputs) {
  const normalized = normalizeInputs(rawInputs);
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(normalized))
    .digest("hex");
}

export async function listRoadmapsByStudent(studentUid) {
  if (!studentUid) {
    throw new AppError("Unauthorized: missing student UID.", 401);
  }

  const snapshot = await db
    .collection(COLLECTION)
    .where("studentUid", "==", studentUid)
    .get();

  const items = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  // Sort in memory by updatedAt/createdAt so no extra composite index is required
  items.sort((a, b) => {
    const aTime = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  });

  return items;
}

export async function getRoadmapByIdForStudent(roadmapId, studentUid) {
  if (!roadmapId) {
    throw new AppError("Roadmap ID is required.", 400);
  }

  const docRef = db.collection(COLLECTION).doc(roadmapId);
  const snap = await docRef.get();

  if (!snap.exists) {
    throw new AppError("Roadmap not found.", 404);
  }

  const data = snap.data();
  if (data.studentUid !== studentUid) {
    throw new AppError("Forbidden: you do not own this roadmap.", 403);
  }

  return { id: snap.id, ...data };
}

export async function findCachedRoadmapByInputs(studentUid, rawInputs) {
  if (!studentUid) return null;
  const inputHash = computeRoadmapInputHash(rawInputs);

  const snapshot = await db
    .collection(COLLECTION)
    .where("studentUid", "==", studentUid)
    .where("inputHash", "==", inputHash)
    .limit(1)
    .get();

  if (snapshot.empty) return null;

  const doc = snapshot.docs[0];
  return { id: doc.id, ...doc.data() };
}

export async function createOrReplaceCachedRoadmap({
  studentUid,
  inputs,
  roadmap,
  replaceExistingId = null,
}) {
  if (!studentUid) {
    throw new AppError("Unauthorized: missing student UID.", 401);
  }

  const normalizedInputs = normalizeInputs(inputs);
  const inputHash = computeRoadmapInputHash(normalizedInputs);
  const now = admin.firestore.FieldValue.serverTimestamp();

  const documentData = {
    studentUid,
    title: roadmap.targetRole || normalizedInputs.targetRole || "Career Roadmap",
    inputs: normalizedInputs,
    inputHash,
    roadmap,
    progress: {
      completedKeys: [],
      updatedAt: now,
    },
    createdAt: now,
    updatedAt: now,
  };

  if (replaceExistingId) {
    const existing = await getRoadmapByIdForStudent(replaceExistingId, studentUid);
    await db
      .collection(COLLECTION)
      .doc(existing.id)
      .set(
        {
          ...documentData,
          createdAt: existing.createdAt || now,
        },
        { merge: false }
      );
    const updatedSnap = await db.collection(COLLECTION).doc(existing.id).get();
    return { id: updatedSnap.id, ...updatedSnap.data() };
  }

  const docRef = await db.collection(COLLECTION).add(documentData);
  const createdSnap = await docRef.get();
  return { id: createdSnap.id, ...createdSnap.data() };
}

export async function updateRoadmapProgress(roadmapId, studentUid, completedKeys) {
  await getRoadmapByIdForStudent(roadmapId, studentUid);

  const cleanKeys = Array.from(
    new Set(
      (Array.isArray(completedKeys) ? completedKeys : [])
        .map((k) => String(k).trim())
        .filter(Boolean)
    )
  );

  const now = admin.firestore.FieldValue.serverTimestamp();
  const docRef = db.collection(COLLECTION).doc(roadmapId);

  await docRef.update({
    "progress.completedKeys": cleanKeys,
    "progress.updatedAt": now,
    updatedAt: now,
  });

  const updatedSnap = await docRef.get();
  return { id: updatedSnap.id, ...updatedSnap.data() };
}