export type GradeLevel = 5 | 6 | 7 | 8 | 9;

export type MemorizationStatus = 'none' | 'plus' | 'partial' | 'minus';

export interface SurahVerse {
  number: number;
  arabic: string;
  reading: string;
  meaning: string;
}

export interface SurahItem {
  id: string;
  title: string;
  category: 'Sure' | 'Dua';
  recommendedGrades: GradeLevel[];
  verseCount: number;
  verses: SurahVerse[];
  isCustom?: boolean;
}

export interface MemorizationRecord {
  status: MemorizationStatus;
  updatedAt?: string;
  note?: string;
}

export interface StudentGrades {
  exam1: number | null;
  exam2: number | null;
  performance1: number | null;
  performance2: number | null;
  project: number | null;
  teacherComment: string;
}

export interface Student {
  id: string;
  classId: string;
  schoolNo: string;
  fullName: string;
  username: string;
  password: string;
  memorizations: Record<string, MemorizationRecord>; // key: surahId
  grades: StudentGrades;
}

export interface ClassroomSection {
  id: string;
  name: string; // e.g. "5-A"
  grade: GradeLevel;
  assignedSurahIds: string[];
  academicYear: string;
}

export interface LearningOutcome {
  code: string; // e.g. "DKAB.5.1.1"
  text: string;
}

export interface AnnualPlanWeek {
  id: string;
  grade: GradeLevel;
  term: 1 | 2;
  weekNumber: number;
  dateRange: string;
  unitNumber: number;
  unitTitle: string;
  topic: string;
  outcomes: LearningOutcome[];
  values: string[]; // TYMM Erdem-Değer-Eylem
  relatedSurahId?: string;
  completed: boolean;
  teacherNote: string;
}

export interface InteractiveFlashcard {
  id: string;
  grade: GradeLevel;
  unitTitle: string;
  term: string;
  definition: string;
  hint: string;
}

export interface ClassroomQuizQuestion {
  id: string;
  grade: GradeLevel;
  unitTitle: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TeacherProfile {
  fullName: string;
  schoolName: string;
  branch: string;
  username: string;
  password: string;
  academicYear: string;
}

export interface AppState {
  teacher: TeacherProfile;
  classes: ClassroomSection[];
  students: Student[];
  surahs: SurahItem[];
  plans: AnnualPlanWeek[];
  currentWeekNumber: number;
}

export type SessionState =
  | { role: 'guest' }
  | { role: 'teacher' }
  | { role: 'student'; studentId: string };
