import { MemorizationStatus, Student, StudentGrades } from '../types/dkab';

export function formatTodayTr(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function calculateStudentAverage(grades: StudentGrades): number | null {
  const values = [
    grades.exam1,
    grades.exam2,
    grades.performance1,
    grades.performance2,
    grades.project,
  ].filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));

  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / values.length) * 10) / 10;
}

export interface MemorizationStats {
  plus: number;
  partial: number;
  minus: number;
  none: number;
  total: number;
  percent: number;
}

export function getStudentMemorizationStats(
  student: Student,
  assignedSurahIds: string[]
): MemorizationStats {
  let plus = 0;
  let partial = 0;
  let minus = 0;
  let none = 0;

  for (const surahId of assignedSurahIds) {
    const status = student.memorizations[surahId]?.status ?? 'none';
    if (status === 'plus') plus += 1;
    else if (status === 'partial') partial += 1;
    else if (status === 'minus') minus += 1;
    else none += 1;
  }

  const total = assignedSurahIds.length;
  const percent = total > 0 ? Math.round((plus / total) * 100) : 0;

  return { plus, partial, minus, none, total, percent };
}

export function getNextMemorizationStatus(
  current: MemorizationStatus
): MemorizationStatus {
  switch (current) {
    case 'none':
      return 'plus';
    case 'plus':
      return 'partial';
    case 'partial':
      return 'minus';
    case 'minus':
      return 'none';
  }
}

export function getMemorizationMeta(status: MemorizationStatus): {
  symbol: string;
  shortLabel: string;
  fullLabel: string;
  cellClass: string;
  textClass: string;
} {
  switch (status) {
    case 'plus':
      return {
        symbol: '+',
        shortLabel: 'Artı (+)',
        fullLabel: 'Ezberledi',
        cellClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
        textClass: 'text-emerald-700',
      };
    case 'partial':
      return {
        symbol: '±',
        shortLabel: 'Tekrar (±)',
        fullLabel: 'Kısmen / Tekrar Gerekli',
        cellClass: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
        textClass: 'text-amber-700',
      };
    case 'minus':
      return {
        symbol: '−',
        shortLabel: 'Eksi (−)',
        fullLabel: 'Ezberlemedi',
        cellClass: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
        textClass: 'text-rose-700',
      };
    default:
      return {
        symbol: '·',
        shortLabel: 'Bekliyor',
        fullLabel: 'Henüz Alınmadı',
        cellClass: 'bg-white text-slate-400 border-slate-200 hover:bg-slate-50 hover:text-slate-600',
        textClass: 'text-slate-500',
      };
  }
}

export function normalizeTurkishUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9._-]/g, '');
}
