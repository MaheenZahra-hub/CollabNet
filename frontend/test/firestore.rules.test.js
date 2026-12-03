import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from "firebase/firestore";

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-collabnet",
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync(
        new URL("../../firestore.rules", import.meta.url),
        "utf8"
      ),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv.cleanup();
});

test("a student can create and read their own profile", async () => {
  const db = testEnv.authenticatedContext("student-1", {
    role: "student",
  }).firestore();

  const profile = doc(db, "students/student-1");

  await assertSucceeds(
    setDoc(profile, {
      uid: "student-1",
      role: "student",
      fullName: "Test Student",
    })
  );

  await assertSucceeds(getDoc(profile));
});

test("a student cannot read another student's private profile", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "students/student-2"), {
      uid: "student-2",
      role: "student",
    });
  });

  const db = testEnv.authenticatedContext("student-1", {
    role: "student",
  }).firestore();

  await assertFails(getDoc(doc(db, "students/student-2")));
});

test("a student cannot update another student's profile", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "students/student-2"), {
      uid: "student-2",
      role: "student",
    });
  });

  const db = testEnv.authenticatedContext("student-1", {
    role: "student",
  }).firestore();

  await assertFails(
    updateDoc(doc(db, "students/student-2"), {
      fullName: "Unauthorized Change",
    })
  );
});

test("an organization cannot update a student profile", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "students/student-1"), {
      uid: "student-1",
      role: "student",
    });
  });

  const db = testEnv.authenticatedContext("org-1", {
    role: "organization",
  }).firestore();

  await assertFails(
    updateDoc(doc(db, "students/student-1"), {
      fullName: "Unauthorized Change",
    })
  );
});

test("an unauthenticated user cannot read a student profile", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "students/student-1"), {
      uid: "student-1",
      role: "student",
    });
  });

  const db = testEnv.unauthenticatedContext().firestore();

  await assertFails(getDoc(doc(db, "students/student-1")));
});

test("unspecified collections deny access", async () => {
  const db = testEnv.authenticatedContext("student-1", {
    role: "student",
  }).firestore();

  await assertFails(
    setDoc(doc(db, "teamInvites/invite-1"), {
      fromUid: "student-1",
    })
  );
});
