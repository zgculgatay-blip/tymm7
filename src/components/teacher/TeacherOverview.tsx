import React from 'react';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  MonitorPlay,
  Users,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { getStudentMemorizationStats } from '../../utils/calculations';
import { GradeLevel } from '../../types/dkab';

interface TeacherOverviewProps {
  onNavigate: (tab: 'plans' | 'classes' | 'memorization' | 'settings', classId?: string) => void;
  onOpenSmartboard: (options?: { grade?: GradeLevel; weekNumber?: number; classId?: string }) => void;
}

export function TeacherOverview({ onNavigate, onOpenSmartboard }: TeacherOverviewProps) {
  const { state, setCurrentWeekNumber } = useAppStore();

  const totalStudents = state.students.length;
  const completedPlans = state.plans.filter((p) => p.completed).length;
  const totalPlans = state.plans.length;
  const planPercent = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;

  // Overall memorization completion
  let totalAssignedCells = 0;
  let totalPlusCells = 0;
  let totalPartialCells = 0;
  let totalMinusCells = 0;

  const classSummaries = state.classes.map((cls) => {
    const classStudents = state.students.filter((s) => s.classId === cls.id);
    let plus = 0;
    let partial = 0;
    let minus = 0;
    const totalCells = classStudents.length * cls.assignedSurahIds.length;

    classStudents.forEach((stu) => {
      const stats = getStudentMemorizationStats(stu, cls.assignedSurahIds);
      plus += stats.plus;
      partial += stats.partial;
      minus += stats.minus;
    });

    totalAssignedCells += totalCells;
    totalPlusCells += plus;
    totalPartialCells += partial;
    totalMinusCells += minus;

    const rate = totalCells > 0 ? Math.round((plus / totalCells) * 100) : 0;
    return {
      cls,
      studentCount: classStudents.length,
      plus,
      partial,
      minus,
      totalCells,
      rate,
    };
  });

  const overallPlusRate =
    totalAssignedCells > 0 ? Math.round((totalPlusCells / totalAssignedCells) * 100) : 0;

  // Find active plans around currentWeekNumber for each grade present
  const activeGrades = Array.from(new Set(state.plans.map((p) => p.grade))).sort();
  const currentWeekPlans = activeGrades
    .map((grade) => {
      const gradePlans = state.plans
        .filter((p) => p.grade === grade)
        .sort((a, b) => a.weekNumber - b.weekNumber);
      const exact = gradePlans.find((p) => p.weekNumber === state.currentWeekNumber);
      if (exact) return exact;
      const closest = gradePlans.reduce((prev, curr) =>
        Math.abs(curr.weekNumber - state.currentWeekNumber) <
        Math.abs(prev.weekNumber - state.currentWeekNumber)
          ? curr
          : prev
      );
      return closest;
    })
    .filter(Boolean);

  const availableWeeks = Array.from(new Set(state.plans.map((p) => p.weekNumber))).sort(
    (a, b) => a - b
  );

  return (
    <div className="space-y-8">
      {/* Header Summary & Active Week Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            {state.teacher.schoolName} · {state.teacher.academicYear}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Hoş geldiniz, {state.teacher.fullName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="active-week-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Aktif Ders Haftası:
          </label>
          <select
            id="active-week-select"
            value={state.currentWeekNumber}
            onChange={(e) => setCurrentWeekNumber(Number(e.target.value))}
            className="h-9 px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-700"
          >
            {availableWeeks.map((wk) => (
              <option key={wk} value={wk}>
                {wk}. Hafta
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Şube ve Öğrenci</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {totalStudents}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {state.classes.length} aktif şubede kayıtlı öğrenci
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">TYMM Plan İlerlemesi</span>
            <CheckCircle2 className="w-4 h-4 text-teal-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            %{planPercent}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedPlans} / {totalPlans} plan haftası işlendi
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Sure Ezber Artı (+) Oranı</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            %{overallPlusRate}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {totalPlusCells} artı · {totalPartialCells} tekrar · {totalMinusCells} eksi
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Sure ve Dua Arşivi</span>
            <BookMarked className="w-4 h-4 text-amber-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {state.surahs.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Arapça, okunuş ve meal hazır
          </p>
        </div>
      </div>

      {/* Two-Column Operational Section: This Week's TYMM Lessons & Class Memorization Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* This Week's TYMM Lessons */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {state.currentWeekNumber}. Hafta TYMM Ders Konuları
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sınıf düzeylerine göre aktif haftanın ünite ve öğrenme çıktıları
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Tüm Yıllık Plan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {currentWeekPlans.map((plan) => (
              <div
                key={plan.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-slate-900">{plan.grade}. Sınıf</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{plan.weekNumber}. Hafta ({plan.dateRange})</span>
                    <span aria-hidden="true">·</span>
                    <span>Ünite {plan.unitNumber}: {plan.unitTitle}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{plan.topic}</p>
                  {plan.outcomes[0] && (
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      <span className="font-mono font-medium text-teal-800 mr-1.5">
                        {plan.outcomes[0].code}
                      </span>
                      {plan.outcomes[0].text}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenSmartboard({
                      grade: plan.grade,
                      weekNumber: plan.weekNumber,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-teal-700 hover:text-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MonitorPlay className="w-3.5 h-3.5" />
                  <span>Tahtada Aç</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Class Memorization Progress */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Şube Ezber Durumu
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Şubelere göre sure ezber tamamlama oranları
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('memorization')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Ezber Matrisi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {classSummaries.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600 mb-3">Henüz şube eklenmedi.</p>
              <button
                type="button"
                onClick={() => onNavigate('classes')}
                className="px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 cursor-pointer"
              >
                İlk Şubeyi Oluştur
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {classSummaries.map(({ cls, studentCount, plus, partial, minus, rate }) => (
                <div key={cls.id} className="px-6 py-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div>
                      <span className="text-sm font-semibold text-slate-900">{cls.name}</span>
                      <span className="text-xs text-slate-500 ml-2 tabular-nums">
                        {studentCount} öğrenci · {cls.assignedSurahIds.length} sure
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      %{rate}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-2.5">
                    <div
                      className="h-full bg-teal-700 rounded-full transition-all duration-300"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3 text-slate-600 tabular-nums">
                      <span className="text-emerald-700 font-medium">+ {plus}</span>
                      <span className="text-amber-700 font-medium">± {partial}</span>
                      <span className="text-rose-700 font-medium">− {minus}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onNavigate('memorization', cls.id)}
                        className="text-teal-700 hover:underline font-medium cursor-pointer"
                      >
                        +/- İşaretle
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSmartboard({ classId: cls.id, grade: cls.grade })}
                        className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                      >
                        Tahta
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
