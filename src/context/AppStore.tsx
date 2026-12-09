import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_APP_STATE } from '../data/initialState';
import {
  AnnualPlanWeek,
  AppState,
  ClassroomSection,
  GradeLevel,
  MemorizationStatus,
  SessionState,
  Student,
  StudentGrades,
  SurahItem,
  TeacherProfile,
} from '../types/dkab';
import { formatTodayTr, normalizeTurkishUsername } from '../utils/calculations';

const STORAGE_KEY = 'maarif_dkab_state_v1';
const SESSION_KEY = 'maarif_dkab_session_v1';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AppStoreContextValue {
  state: AppState;
  session: SessionState;
  currentStudent: Student | null;
  loginTeacher: (username: string, password: string) => AuthResult;
  loginStudent: (username: string, password: string) => AuthResult;
  logout: () => void;
  togglePlanCompleted: (planId: string) => void;
  updatePlanNote: (planId: string, note: string) => void;
  addCustomPlanWeek: (week: Omit<AnnualPlanWeek, 'id'>) => void;
  deletePlanWeek: (planId: string) => void;
  setCurrentWeekNumber: (weekNumber: number) => void;
  addClass: (name: string, grade: GradeLevel, assignedSurahIds: string[]) => string;
  updateClassSurahs: (classId: string, assignedSurahIds: string[]) => void;
  deleteClass: (classId: string) => void;
  addStudent: (data: {
    classId: string;
    schoolNo: string;
    fullName: string;
    username: string;
    password: string;
  }) => AuthResult;
  bulkAddStudents: (classId: string, rawText: string) => { added: number; skipped: number };
  updateStudent: (
    studentId: string,
    patch: Partial<Pick<Student, 'schoolNo' | 'fullName' | 'username' | 'password' | 'classId'>>
  ) => AuthResult;
  deleteStudent: (studentId: string) => void;
  setMemorization: (
    studentId: string,
    surahId: string,
    status: MemorizationStatus,
    note?: string
  ) => void;
  updateStudentGrades: (studentId: string, grades: StudentGrades) => void;
  addCustomSurah: (surah: Omit<SurahItem, 'id' | 'isCustom'>) => string;
  updateTeacherProfile: (patch: Partial<TeacherProfile>) => void;
  exportStateJson: () => string;
  importStateJson: (jsonStr: string) => AuthResult;
  resetDemoData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !parsed.teacher || !Array.isArray(parsed.classes) || !Array.isArray(parsed.students)) {
      return INITIAL_APP_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_APP_STATE;
  }
}

function loadInitialSession(): SessionState {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return { role: 'guest' };
    const parsed = JSON.parse(raw) as SessionState;
    if (parsed && (parsed.role === 'teacher' || parsed.role === 'student' || parsed.role === 'guest')) {
      return parsed;
    }
    return { role: 'guest' };
  } catch {
    return { role: 'guest' };
  }
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [session, setSession] = useState<SessionState>(loadInitialSession);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota fallback
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  const currentStudent =
    session.role === 'student'
      ? state.students.find((s) => s.id === session.studentId) ?? null
      : null;

  const loginTeacher = (username: string, password: string): AuthResult => {
    const cleanUser = username.trim().toLowerCase();
    const expectedUser = state.teacher.username.trim().toLowerCase();
    if (cleanUser === expectedUser && password.trim() === state.teacher.password) {
      setSession({ role: 'teacher' });
      return { ok: true };
    }
    return { ok: false, error: 'Öğretmen kullanıcı adı veya şifre hatalı.' };
  };

  const loginStudent = (username: string, password: string): AuthResult => {
    const cleanUser = username.trim().toLowerCase();
    const found = state.students.find(
      (s) => s.username.trim().toLowerCase() === cleanUser && s.password === password.trim()
    );
    if (!found) {
      return {
        ok: false,
        error: 'Öğrenci kullanıcı adı (okul no) veya şifre eşleşmedi.',
      };
    }
    setSession({ role: 'student', studentId: found.id });
    return { ok: true };
  };

  const logout = () => {
    setSession({ role: 'guest' });
  };

  const togglePlanCompleted = (planId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id === planId ? { ...p, completed: !p.completed } : p
      ),
    }));
  };

  const updatePlanNote = (planId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id === planId ? { ...p, teacherNote: note } : p
      ),
    }));
  };

  const addCustomPlanWeek = (week: Omit<AnnualPlanWeek, 'id'>) => {
    const id = `plan-custom-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      plans: [...prev.plans, { ...week, id }].sort((a, b) =>
        a.grade === b.grade ? a.weekNumber - b.weekNumber : a.grade - b.grade
      ),
    }));
  };

  const deletePlanWeek = (planId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== planId),
    }));
  };

  const setCurrentWeekNumber = (weekNumber: number) => {
    setState((prev) => ({ ...prev, currentWeekNumber: weekNumber }));
  };

  const addClass = (
    name: string,
    grade: GradeLevel,
    assignedSurahIds: string[]
  ): string => {
    const id = `cls-${Date.now()}`;
    const newClass: ClassroomSection = {
      id,
      name: name.trim().toUpperCase(),
      grade,
      assignedSurahIds,
      academicYear: state.teacher.academicYear,
    };
    setState((prev) => ({
      ...prev,
      classes: [...prev.classes, newClass],
    }));
    return id;
  };

  const updateClassSurahs = (classId: string, assignedSurahIds: string[]) => {
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === classId ? { ...c, assignedSurahIds } : c
      ),
    }));
  };

  const deleteClass = (classId: string) => {
    setState((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
      students: prev.students.filter((s) => s.classId !== classId),
    }));
  };

  const addStudent = (data: {
    classId: string;
    schoolNo: string;
    fullName: string;
    username: string;
    password: string;
  }): AuthResult => {
    const cleanUser = normalizeTurkishUsername(data.username || data.schoolNo);
    if (!cleanUser) {
      return { ok: false, error: 'Geçerli bir kullanıcı adı veya okul numarası girin.' };
    }
    const exists = state.students.some(
      (s) => s.username.toLowerCase() === cleanUser
    );
    if (exists) {
      return { ok: false, error: `"${cleanUser}" kullanıcı adı başka bir öğrencide kayıtlı.` };
    }
    const newStudent: Student = {
      id: `stu-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      classId: data.classId,
      schoolNo: data.schoolNo.trim() || cleanUser,
      fullName: data.fullName.trim(),
      username: cleanUser,
      password: data.password.trim() || '1234',
      memorizations: {},
      grades: {
        exam1: null,
        exam2: null,
        performance1: null,
        performance2: null,
        project: null,
        teacherComment: '',
      },
    };
    setState((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));
    return { ok: true };
  };

  const bulkAddStudents = (
    classId: string,
    rawText: string
  ): { added: number; skipped: number } => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let added = 0;
    let skipped = 0;
    const newStudents: Student[] = [];
    const existingUsernames = new Set(
      state.students.map((s) => s.username.toLowerCase())
    );

    lines.forEach((line, idx) => {
      // Accepts formats: "510 - Ali Veli", "510, Ali Veli", "510 Ali Veli", or just "Ali Veli"
      const match = line.match(/^(\d+)\s*[-,;.\t ]+\s*(.+)$/);
      let schoolNo = '';
      let fullName = '';
      if (match) {
        schoolNo = match[1].trim();
        fullName = match[2].trim();
      } else {
        fullName = line;
        schoolNo = String(900 + state.students.length + idx + 1);
      }
      if (!fullName) {
        skipped += 1;
        return;
      }
      let username = normalizeTurkishUsername(schoolNo);
      if (!username || existingUsernames.has(username)) {
        username = normalizeTurkishUsername(`${fullName.split(' ')[0]}.${schoolNo}`);
      }
      if (!username || existingUsernames.has(username)) {
        skipped += 1;
        return;
      }
      existingUsernames.add(username);
      newStudents.push({
        id: `stu-${Date.now()}-${idx}`,
        classId,
        schoolNo,
        fullName,
        username,
        password: schoolNo.length >= 4 ? schoolNo : '1234',
        memorizations: {},
        grades: {
          exam1: null,
          exam2: null,
          performance1: null,
          performance2: null,
          project: null,
          teacherComment: '',
        },
      });
      added += 1;
    });

    if (newStudents.length > 0) {
      setState((prev) => ({
        ...prev,
        students: [...prev.students, ...newStudents],
      }));
    }
    return { added, skipped };
  };

  const updateStudent = (
    studentId: string,
    patch: Partial<Pick<Student, 'schoolNo' | 'fullName' | 'username' | 'password' | 'classId'>>
  ): AuthResult => {
    if (patch.username !== undefined) {
      const cleanUser = normalizeTurkishUsername(patch.username);
      const duplicate = state.students.some(
        (s) => s.id !== studentId && s.username.toLowerCase() === cleanUser
      );
      if (!cleanUser) {
        return { ok: false, error: 'Kullanıcı adı boş olamaz.' };
      }
      if (duplicate) {
        return { ok: false, error: 'Bu kullanıcı adı başka bir öğrenci tarafından kullanılıyor.' };
      }
      patch = { ...patch, username: cleanUser };
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, ...patch } : s
      ),
    }));
    return { ok: true };
  };

  const deleteStudent = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
  };

  const setMemorization = (
    studentId: string,
    surahId: string,
    status: MemorizationStatus,
    note?: string
  ) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => {
        if (s.id !== studentId) return s;
        const existing = s.memorizations[surahId];
        return {
          ...s,
          memorizations: {
            ...s.memorizations,
            [surahId]: {
              status,
              updatedAt: status === 'none' ? undefined : formatTodayTr(),
              note: note !== undefined ? note : existing?.note ?? '',
            },
          },
        };
      }),
    }));
  };

  const updateStudentGrades = (studentId: string, grades: StudentGrades) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, grades } : s
      ),
    }));
  };

  const addCustomSurah = (surah: Omit<SurahItem, 'id' | 'isCustom'>): string => {
    const id = `surah-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      surahs: [...prev.surahs, { ...surah, id, isCustom: true }],
    }));
    return id;
  };

  const updateTeacherProfile = (patch: Partial<TeacherProfile>) => {
    setState((prev) => ({
      ...prev,
      teacher: { ...prev.teacher, ...patch },
    }));
  };

  const exportStateJson = (): string => {
    return JSON.stringify(state, null, 2);
  };

  const importStateJson = (jsonStr: string): AuthResult => {
    try {
      const parsed = JSON.parse(jsonStr) as AppState;
      if (!parsed.teacher || !Array.isArray(parsed.classes) || !Array.isArray(parsed.students)) {
        return { ok: false, error: 'Geçersiz yedek dosyası formatı.' };
      }
      setState(parsed);
      return { ok: true };
    } catch {
      return { ok: false, error: 'JSON dosyası okunamadı.' };
    }
  };

  const resetDemoData = () => {
    setState(INITIAL_APP_STATE);
  };

  return (
    <AppStoreContext.Provider
      value={{
        state,
        session,
        currentStudent,
        loginTeacher,
        loginStudent,
        logout,
        togglePlanCompleted,
        updatePlanNote,
        addCustomPlanWeek,
        deletePlanWeek,
        setCurrentWeekNumber,
        addClass,
        updateClassSurahs,
        deleteClass,
        addStudent,
        bulkAddStudents,
        updateStudent,
        deleteStudent,
        setMemorization,
        updateStudentGrades,
        addCustomSurah,
        updateTeacherProfile,
        exportStateJson,
        importStateJson,
        resetDemoData,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
