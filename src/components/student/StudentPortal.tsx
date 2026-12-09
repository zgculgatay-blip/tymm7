import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  LogOut,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { MemorizationStatus } from '../../types/dkab';
import {
  calculateStudentAverage,
  getMemorizationMeta,
  getStudentMemorizationStats,
} from '../../utils/calculations';

export function StudentPortal() {
  const { state, currentStudent, logout } = useAppStore();
  const [activeTab, setActiveTab] = useState<'memorization' | 'practice' | 'grades' | 'plan'>(
    'memorization'
  );
  const [practiceSurahId, setPracticeSurahId] = useState<string>('');
  const [hiddenVerses, setHiddenVerses] = useState<Record<number, boolean>>({});
  const [showArabic, setShowArabic] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const studentClass = useMemo(
    () => state.classes.find((c) => c.id === currentStudent?.classId) ?? null,
    [state.classes, currentStudent]
  );

  const assignedSurahs = useMemo(() => {
    if (!studentClass) return [];
    return studentClass.assignedSurahIds
      .map((id) => state.surahs.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [studentClass, state.surahs]);

  const gradePlans = useMemo(() => {
    if (!studentClass) return [];
    return state.plans
      .filter((p) => p.grade === studentClass.grade)
      .sort((a, b) => a.weekNumber - b.weekNumber);
  }, [state.plans, studentClass]);

  if (!currentStudent || !studentClass) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-sm">
          <p className="text-sm text-slate-700 mb-4">Öğrenci kaydı bulunamadı.</p>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg cursor-pointer"
          >
            Giriş Ekranına Dön
          </button>
        </div>
      </div>
    );
  }

  const stats = getStudentMemorizationStats(currentStudent, studentClass.assignedSurahIds);
  const avg = calculateStudentAverage(currentStudent.grades);
  const activePracticeSurah =
    state.surahs.find((s) => s.id === practiceSurahId) ?? assignedSurahs[0] ?? state.surahs[0];

  const openPracticeFor = (surahId: string) => {
    setPracticeSurahId(surahId);
    setHiddenVerses({});
    setActiveTab('practice');
  };

  const toggleSpeakText = (key: string, text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (speakingId === key) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 0.88;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(key);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Maarif DKAB
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {(
              [
                { id: 'memorization', label: 'Sure Ezberlerim' },
                { id: 'practice', label: 'Ezber Çalış' },
                { id: 'grades', label: 'Ders Notlarım' },
                { id: 'plan', label: 'Haftalık Konular' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === item.id
                    ? 'border-teal-700 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={logout}
            className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Çıkış Yap</span>
          </button>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-slate-200 px-3 py-2 flex items-center gap-1 overflow-x-auto bg-slate-50">
          {(
            [
              { id: 'memorization', label: 'Ezberlerim' },
              { id: 'practice', label: 'Ezber Çalış' },
              { id: 'grades', label: 'Notlarım' },
              { id: 'plan', label: 'Konular' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Student Identity & Summary Strip */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1">
              {state.teacher.schoolName} · {studentClass.name} Şubesi · Okul No {currentStudent.schoolNo}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Merhaba, {currentStudent.fullName}
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Ders Öğretmeni: <strong className="text-slate-700 font-medium">{state.teacher.fullName}</strong>
          </p>
        </div>

        {/* 4-Column Personal KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <p className="text-xs text-slate-500 mb-2">Ezberlenen Sure (+)</p>
            <p className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {stats.plus} / {stats.total}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">Tamamlama: %{stats.percent}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <p className="text-xs text-slate-500 mb-2">Tekrar / Eksik</p>
            <p className="font-mono text-2xl font-semibold text-amber-700 tabular-nums">
              {stats.partial + stats.minus}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {stats.partial} tekrar · {stats.minus} eksi
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <p className="text-xs text-slate-500 mb-2">Ders Not Ortalamam</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {avg !== null ? avg : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Yazılı ve performans ortalaması</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <p className="text-xs text-slate-500 mb-2">Aktif Ders Haftası</p>
            <p className="font-mono text-2xl font-semibold text-teal-700 tabular-nums">
              {state.currentWeekNumber}. Hafta
            </p>
            <p className="text-xs text-slate-500 mt-1">{studentClass.grade}. Sınıf TYMM</p>
          </div>
        </div>

        {/* ==================== TAB 1: MEMORIZATION STATUS ==================== */}
        {activeTab === 'memorization' && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Sure ve Dua Ezber Durumum
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Öğretmeninin verdiği artı (+), tekrar (±), eksi (−) ve geri bildirim notları
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                %{stats.percent} Tamamlandı
              </span>
            </div>

            <div className="w-full h-1.5 bg-slate-100">
              <div
                className="h-full bg-teal-700 transition-all duration-300"
                style={{ width: `${stats.percent}%` }}
              />
            </div>

            <div className="divide-y divide-slate-200">
              {assignedSurahs.map((surah) => {
                const rec = currentStudent.memorizations[surah.id];
                const status: MemorizationStatus = rec?.status ?? 'none';
                const meta = getMemorizationMeta(status);

                return (
                  <div
                    key={surah.id}
                    className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-semibold text-slate-900">{surah.title}</h3>
                        <span className="text-xs text-slate-500">
                          {surah.category} · {surah.verseCount} bölüm
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold ${meta.textClass}`}>
                          {meta.symbol} {meta.fullLabel}
                        </span>
                        {rec?.updatedAt && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-500 font-mono tabular-nums">
                              Tarih: {rec.updatedAt}
                            </span>
                          </>
                        )}
                      </div>
                      {rec?.note && (
                        <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-2 max-w-xl">
                          <strong className="font-medium text-slate-900">Öğretmen Notu:</strong>{' '}
                          {rec.note}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openPracticeFor(surah.id)}
                      className="h-9 px-4 bg-white border border-slate-300 hover:border-teal-700 hover:text-teal-800 text-slate-800 text-xs font-medium rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-teal-700" />
                      <span>Metni Aç ve Çalış</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== TAB 2: INTERACTIVE SURAH PRACTICE ==================== */}
        {activeTab === 'practice' && activePracticeSurah && (
          <section className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={activePracticeSurah.id}
                  onChange={(e) => {
                    setPracticeSurahId(e.target.value);
                    setHiddenVerses({});
                  }}
                  className="h-9 px-3 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-900"
                >
                  {assignedSurahs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowArabic((v) => !v)}
                  className={`h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                    showArabic
                      ? 'bg-teal-50 border-teal-600/50 text-teal-800'
                      : 'bg-white border-slate-300 text-slate-600'
                  }`}
                >
                  Arapça
                </button>
                <button
                  type="button"
                  onClick={() => setShowMeaning((v) => !v)}
                  className={`h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                    showMeaning
                      ? 'bg-teal-50 border-teal-600/50 text-teal-800'
                      : 'bg-white border-slate-300 text-slate-600'
                  }`}
                >
                  Türkçe Meali
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const allHidden = activePracticeSurah.verses.every(
                      (v) => hiddenVerses[v.number]
                    );
                    const next: Record<number, boolean> = {};
                    activePracticeSurah.verses.forEach((v) => {
                      next[v.number] = !allHidden;
                    });
                    setHiddenVerses(next);
                  }}
                  className="h-9 px-3.5 bg-slate-900 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Tümünü Gizle / Göster</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleSpeakText(
                      'full',
                      activePracticeSurah.verses.map((v) => v.reading).join(' ')
                    )
                  }
                  className="h-9 px-3.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {speakingId === 'full' ? (
                    <VolumeX className="w-3.5 h-3.5 text-teal-700" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-teal-700" />
                  )}
                  <span>{speakingId === 'full' ? 'Durdur' : 'Dinle'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {activePracticeSurah.verses.map((v) => {
                const isHidden = Boolean(hiddenVerses[v.number]);
                return (
                  <div key={v.number} className="p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                        {v.number}. Bölüm
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleSpeakText(`v-${v.number}`, v.reading)}
                          className="p-1.5 text-slate-500 hover:text-teal-700 rounded-md cursor-pointer"
                          title="Bu bölümü sesli dinle"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHiddenVerses((prev) => ({
                              ...prev,
                              [v.number]: !prev[v.number],
                            }))
                          }
                          className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-md inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{isHidden ? 'Göster' : 'Kendini Dene'}</span>
                        </button>
                      </div>
                    </div>

                    {showArabic && (
                      <p
                        className={`font-arabic text-2xl sm:text-3xl text-right text-slate-900 leading-loose transition-all ${
                          isHidden ? 'blur-md select-none' : ''
                        }`}
                      >
                        {v.arabic}
                      </p>
                    )}

                    <p
                      className={`text-base font-medium text-slate-900 transition-all ${
                        isHidden ? 'blur-md select-none' : ''
                      }`}
                    >
                      {v.reading}
                    </p>

                    {showMeaning && (
                      <p className="text-sm text-slate-600 leading-relaxed">{v.meaning}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== TAB 3: STUDENT GRADES ==================== */}
        {activeTab === 'grades' && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-teal-700" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Din Kültürü ve Ahlak Bilgisi Notlarım
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              {(
                [
                  { label: '1. Yazılı', val: currentStudent.grades.exam1 },
                  { label: '2. Yazılı', val: currentStudent.grades.exam2 },
                  { label: 'Performans 1', val: currentStudent.grades.performance1 },
                  { label: 'Performans 2', val: currentStudent.grades.performance2 },
                  { label: 'Proje', val: currentStudent.grades.project },
                  { label: 'Genel Ortalama', val: avg, highlight: true },
                ] as const
              ).map((g) => (
                <div
                  key={g.label}
                  className={`p-5 text-center ${'highlight' in g && g.highlight ? 'bg-teal-50/50' : ''}`}
                >
                  <p className="text-xs text-slate-500 mb-2">{g.label}</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {g.val !== null ? g.val : '—'}
                  </p>
                </div>
              ))}
            </div>

            {currentStudent.grades.teacherComment && (
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Öğretmen Genel Değerlendirme Notu
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {currentStudent.grades.teacherComment}
                </p>
              </div>
            )}
          </section>
        )}

        {/* ==================== TAB 4: WEEKLY TYMM PLAN ==================== */}
        {activeTab === 'plan' && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-teal-700" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {studentClass.grade}. Sınıf TYMM Haftalık Ders Konularım
              </h2>
            </div>

            <div className="divide-y divide-slate-200">
              {gradePlans.map((plan) => (
                <div key={plan.id} className="p-5 sm:px-6 flex flex-col sm:flex-row gap-4">
                  <div className="sm:w-40 shrink-0">
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {plan.weekNumber}. Hafta
                    </p>
                    <p className="text-xs text-slate-500">{plan.dateRange}</p>
                    {plan.completed && (
                      <p className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium mt-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>İşlendi</span>
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-500">
                      Ünite {plan.unitNumber} · {plan.unitTitle}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900">{plan.topic}</h3>
                    {plan.outcomes.map((o) => (
                      <p key={o.code} className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-mono font-medium text-teal-800 mr-1.5">{o.code}</span>
                        {o.text}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
