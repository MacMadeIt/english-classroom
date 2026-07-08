import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

// All schools - only meaningful for a site-admin choosing which school's
// Management portal to view. A regular school_admin only ever sees their
// own org, so this hook isn't used for them.
export function useOrgList() {
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isFirebaseConfigured) {
        setLoading(false);
        return;
      }
      const snap = await getDocs(collection(db, "organizations"));
      if (cancelled) return;
      setOrgs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { orgs, loading };
}

// Everything a Management portal roster needs for one school: its
// teachers, its classrooms, and the students who've joined any of those
// classrooms. Three queries rather than one big join, since Firestore
// doesn't do joins - all scoped by orgId, which is already stamped onto
// teachers (via org invite redemption), classrooms (at creation), and now
// students too (via joinClassroomByCode).
export function useOrgRoster(orgId) {
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(Boolean(orgId));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!orgId || !isFirebaseConfigured) {
        setTeachers([]);
        setClassrooms([]);
        setStudents([]);
        setLoading(false);
        return;
      }
      setLoading(true);

      const teachersSnap = await getDocs(
        query(collection(db, "users"), where("role", "==", "teacher"), where("orgId", "==", orgId))
      );
      const classroomsSnap = await getDocs(
        query(collection(db, "classrooms"), where("orgId", "==", orgId))
      );

      if (cancelled) return;

      const teacherList = teachersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const classroomList = classroomsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // array-contains-any errors on an empty array and caps at 30 values -
      // chunk defensively even though a school this size is a long way off.
      const classroomIds = classroomList.map((c) => c.id);
      let studentList = [];
      for (let i = 0; i < classroomIds.length; i += 30) {
        const chunk = classroomIds.slice(i, i + 30);
        if (chunk.length === 0) continue;
        const studentsSnap = await getDocs(
          query(
            collection(db, "users"),
            where("role", "==", "student"),
            where("classroomIds", "array-contains-any", chunk)
          )
        );
        studentList = studentList.concat(studentsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
      // Dedupe (a student in multiple of this org's classrooms would
      // otherwise appear once per chunk/classroom overlap).
      const byId = new Map(studentList.map((s) => [s.id, s]));

      if (cancelled) return;
      setTeachers(teacherList);
      setClassrooms(classroomList);
      setStudents([...byId.values()]);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  return { teachers, classrooms, students, loading };
}
