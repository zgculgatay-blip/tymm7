import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dices,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { CLASSROOM_QUIZ_QUESTIONS, INTERACTIVE_FLASHCARDS } from '../../data/tymmPlans';
import { GradeLevel, MemorizationStatus } from '../../types/dkab';
import { getMemorizationMeta } from '../../utils/calculations';

const BANNER_IMAGE = '/src/assets/images/smartboard_study_banner_1796806973304.jpg';

export interface SmartboardLaunchOptions {
  grade?: GradeLevel;
  weekNumber?: number;
  classId?: string;
  surahId?: string;
  initialTab?: 'lesson' | 'surah' | 'rollcall' | 'activity';
}

interface SmartboardModeProps {
  options?: SmartboardLaunchOptions;
  onExit: () => void;
}

export function SmartboardMode({ options, onExit }: SmartboardModeProps) {
  const { state, setMemorization, togglePlanCompleted } = useAppStore();

  const [darkBoard, setDarkBoard] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<'lesson' | 'surah' | 'rollcall' | 'activity'>(
    options?.initialTab ||
      (options?.surahId ? 'surah' : options?.classId ? 'rollcall' : 'lesson')
  );

  // Lesson Board State
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(options?.grade ?? 5);
  const gradePlans = useMemo(
    () =>
      state.plans
        .filter((p) => p.grade === selectedGrade)
        .sort((a, b) => a.weekNumber - b.weekNumber),
    [state.plans, selectedGrade]
  );

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  useEffect(() => {
    if (gradePlans.length === 0) return;
    if (options?.weekNumber) {
      const match = gradePlans.find((p) => p.weekNumber === options.weekNumber);
      if (match) {
        setSelectedPlanId(match.id);
        return;
      }
    }
    if (!gradePlans.some((p) => p.id === selectedPlanId)) {
      const current =
        gradePlans.find((p) => p.weekNumber === state.currentWeekNumber) ?? gradePlans[0];
      setSelectedPlanId(current.id);
    }
  }, [gradePlans, options?.weekNumber, selectedPlanId, state.currentWeekNumber]);

  const activePlan = gradePlans.find((p) => p.id === selectedPlanId) ?? gradePlans[0] ?? null;

  // Classroom Countdown Timer
  const [timerSeconds, setTimerSeconds] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Surah Board State
  const [selectedSurahId, setSelectedSurahId] = useState<string>(
    options?.surahId || state.surahs[0]?.id || 'fatiha'
  );
  const [showArabic, setShowArabic] = useState(true);
  const [showReading, setShowReading] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [surahMode, setSurahMode] = useState<'full' | 'step'>('full');
  const [verseIdx, setVerseIdx] = useState(0);
  const [blurReading, setBlurReading] = useState(false);
  const [fontScale, setFontScale] = useState<1 | 2 | 3>(2);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const activeSurah = state.surahs.find((s) => s.id === selectedSurahId) ?? state.surahs[0];

  useEffect(() => {
    setVerseIdx(0);
    setBlurReading(false);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [selectedSurahId]);

  const toggleSpeak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 0.88;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  // Rollcall (+/-) Board State
  const [rollClassId, setRollClassId] = useState<string>(
    options?.classId || state.classes[0]?.id || ''
  );
  const rollClass = state.classes.find((c) => c.id === rollClassId) ?? state.classes[0] ?? null;
  const rollSurahs = rollClass
    ? rollClass.assignedSurahIds
        .map((id) => state.surahs.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
    : [];
  const [rollSurahId, setRollSurahId] = useState<string>(
    options?.surahId || rollSurahs[0]?.id || state.surahs[0]?.id || ''
  );

  useEffect(() => {
    if (rollSurahs.length > 0 && !rollSurahs.some((s) => s.id === rollSurahId)) {
      setRollSurahId(rollSurahs[0].id);
    }
  }, [rollSurahs, rollSurahId]);

  const rollStudents = rollClass
    ? state.students
        .filter((s) => s.classId === rollClass.id)
        .sort((a, b) => a.schoolNo.localeCompare(b.schoolNo, 'tr', { numeric: true }))
    : [];

  const [pickedStudentId, setPickedStudentId] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  const runRandomPicker = () => {
    if (rollStudents.length === 0 || isSpinning) return;
    // Prefer students who haven't completed ('plus') this Surah yet
    const pending = rollStudents.filter(
      (s) => s.memorizations[rollSurahId]?.status !== 'plus'
    );
    const pool = pending.length > 0 ? pending : rollStudents;

    setIsSpinning(true);
    let ticks = 0;
    const interval = window.setInterval(() => {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      setPickedStudentId(candidate.id);
      ticks += 1;
      if (ticks >= 14) {
        window.clearInterval(interval);
        setIsSpinning(false);
      }
    }, 85);
  };

  const pickedStudent = rollStudents.find((s) => s.id === pickedStudentId) ?? null;

  // Interactive Activity (Flashcards & Quiz) State
  const [activitySubTab, setActivitySubTab] = useState<'flashcards' | 'quiz'>('flashcards');
  const gradeCards = useMemo(() => {
    const exact = INTERACTIVE_FLASHCARDS.filter((c) => c.grade === selectedGrade);
    return exact.length > 0 ? exact : INTERACTIVE_FLASHCARDS;
  }, [selectedGrade]);
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  const gradeQuestions = useMemo(() => {
    const exact = CLASSROOM_QUIZ_QUESTIONS.filter((q) => q.grade === selectedGrade);
    return exact.length > 0 ? exact : CLASSROOM_QUIZ_QUESTIONS;
  }, [selectedGrade]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    setCardIdx(0);
    setCardFlipped(false);
    setQuizIdx(0);
    setSelectedOption(null);
  }, [selectedGrade]);

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be blocked in sandboxed iframe
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const boardBg = darkBoard ? 'bg-slate-950 text-slate-100' : 'bg-[#F8FAFC] text-slate-900';
  const surfaceBg = darkBoard
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const mutedText = darkBoard ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className={`min-h-screen flex flex-col transition-colors ${boardBg}`}>
      {/* Top Smartboard Control Bar */}
      <header
        className={`h-16 px-4 sm:px-6 border-b flex items-center justify-between gap-4 shrink-0 ${
          darkBoard ? 'bg-slate-900/95 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExit}
            className={`h-10 px-3.5 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              darkBoard
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Panele Dön</span>
          </button>
          <span className="hidden md:inline font-display font-semibold text-base tracking-tight whitespace-nowrap">
            Akıllı Tahta Modu
          </span>
        </div>

        {/* 4 Touch-Friendly Mode Tabs */}
        <nav className="flex items-center gap-1 p-1 rounded-xl overflow-x-auto bg-slate-800/10 dark:bg-slate-800">
          {(
            [
              { id: 'lesson', label: 'TYMM Ders', icon: BookOpen },
              { id: 'surah', label: 'Sure Tahtası', icon: Layers },
              { id: 'rollcall', label: 'Ezber +/- & Kura', icon: Users },
              { id: 'activity', label: 'Kart & Soru', icon: HelpCircle },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white'
                    : darkBoard
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkBoard((d) => !d)}
            title={darkBoard ? 'Aydınlık tahta teması' : 'Koyu tahta teması'}
            className={`h-10 w-10 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              darkBoard
                ? 'border-slate-700 text-amber-300 hover:bg-slate-800'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {darkBoard ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Tam ekran aç / kapat"
            className={`h-10 w-10 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              darkBoard
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Projection Canvas */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-5 sm:p-8 flex flex-col gap-6">
        {/* ==================== TAB 1: TYMM LESSON BOARD ==================== */}
        {activeTab === 'lesson' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Stage: Large Projection Topic & Outcomes */}
            <div className={`lg:col-span-8 rounded-2xl border p-6 sm:p-8 space-y-6 ${surfaceBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5 border-current/10">
                <div className="flex flex-wrap items-center gap-1.5">
                  {([5, 6, 7, 8, 9] as GradeLevel[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGrade(g)}
                      className={`h-10 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                        selectedGrade === g
                          ? 'bg-teal-700 text-white'
                          : darkBoard
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {g}. Sınıf
                    </button>
                  ))}
                </div>

                {gradePlans.length > 0 && (
                  <select
                    value={activePlan?.id ?? ''}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className={`h-10 px-3.5 rounded-lg border text-sm font-mono tabular-nums ${
                      darkBoard
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    {gradePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.weekNumber}. Hafta — {p.dateRange}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {activePlan ? (
                <div className="space-y-6">
                  <div>
                    <p className="text-sm font-medium text-teal-500">
                      {activePlan.grade}. Sınıf · Ünite {activePlan.unitNumber}: {activePlan.unitTitle} ·{' '}
                      {activePlan.weekNumber}. Hafta ({activePlan.dateRange})
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mt-2 leading-tight">
                      {activePlan.topic}
                    </h1>
                  </div>

                  {/* Outcomes */}
                  <div className="space-y-3">
                    <h2 className={`text-sm font-semibold ${mutedText}`}>
                      TYMM Öğrenme Çıktıları (Kazanımlar)
                    </h2>
                    <div className="space-y-3">
                      {activePlan.outcomes.map((o) => (
                        <div
                          key={o.code}
                          className={`p-5 rounded-xl border ${
                            darkBoard
                              ? 'bg-slate-800/60 border-slate-700'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <p className="font-mono text-sm font-semibold text-teal-500 mb-1.5 tabular-nums">
                            {o.code}
                          </p>
                          <p className="text-lg sm:text-xl leading-relaxed font-medium">
                            {o.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Values & Teacher Note */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-current/10">
                    <div className="text-sm">
                      <span className={mutedText}>Erdem ve Değerler: </span>
                      <span className="font-medium">{activePlan.values.join(' · ')}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      {activePlan.relatedSurahId && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSurahId(activePlan.relatedSurahId!);
                            setActiveTab('surah');
                          }}
                          className="h-11 px-5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold cursor-pointer"
                        >
                          İlgili Sureyi Tahtada Aç
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => togglePlanCompleted(activePlan.id)}
                        className={`h-11 px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                          activePlan.completed
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : darkBoard
                            ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        <span>{activePlan.completed ? 'Ders İşlendi' : 'İşlendi İşaretle'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className={mutedText}>Bu sınıf düzeyi için plan kaydı bulunamadı.</p>
              )}
            </div>

            {/* Right Deck: Classroom Activity Timer & Teacher Note */}
            <div className="lg:col-span-4 space-y-5">
              <div className={`rounded-2xl border p-6 space-y-5 ${surfaceBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-teal-500" />
                    <h2 className="font-display text-lg font-semibold">Etkinlik Zamanlayıcı</h2>
                  </div>
                </div>

                <div className="text-center py-4">
                  <p className="font-mono text-6xl font-bold tracking-tight tabular-nums">
                    {formatTimer(timerSeconds)}
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[60, 180, 300, 600].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(sec);
                      }}
                      className={`h-10 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                        darkBoard
                          ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {sec / 60} dk
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="h-12 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{timerRunning ? 'Duraklat' : 'Başlat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(180);
                    }}
                    className={`h-12 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                      darkBoard
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Sıfırla</span>
                  </button>
                </div>
              </div>

              {activePlan?.teacherNote && (
                <div className={`rounded-2xl border p-6 ${surfaceBg}`}>
                  <h3 className={`text-xs font-semibold mb-2 ${mutedText}`}>
                    Öğretmen Ders Notu
                  </h3>
                  <p className="text-base leading-relaxed">{activePlan.teacherNote}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: INTERACTIVE SURAH & PRAYER BOARD ==================== */}
        {activeTab === 'surah' && activeSurah && (
          <div className="space-y-5">
            {/* Editorial Banner & Controls */}
            <div className={`rounded-2xl border overflow-hidden ${surfaceBg}`}>
              <div className="relative h-28 sm:h-32 overflow-hidden bg-slate-900">
                <img
                  src={BANNER_IMAGE}
                  alt="Çalışma masasında açık kitap"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/40" />
                <div className="absolute inset-0 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-teal-300 font-medium">
                      Etkileşimli Sure ve Dua Ezber Tahtası
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      {activeSurah.title}
                    </h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeSurah.id}
                      onChange={(e) => setSelectedSurahId(e.target.value)}
                      className="h-11 px-4 rounded-xl bg-slate-900/90 text-white border border-white/20 text-sm font-medium"
                    >
                      {state.surahs.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({s.category})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Board Control Strip */}
              <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-t border-current/10">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSurahMode('full')}
                    className={`h-10 px-4 rounded-lg text-sm font-medium cursor-pointer ${
                      surahMode === 'full'
                        ? 'bg-teal-700 text-white'
                        : darkBoard
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Tam Metin
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurahMode('step')}
                    className={`h-10 px-4 rounded-lg text-sm font-medium cursor-pointer ${
                      surahMode === 'step'
                        ? 'bg-teal-700 text-white'
                        : darkBoard
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Ayet Ayet Ezber Kartı
                  </button>

                  <span className={`mx-1 ${mutedText}`}>|</span>

                  {(
                    [
                      { label: 'Arapça', val: showArabic, set: setShowArabic },
                      { label: 'Okunuş', val: showReading, set: setShowReading },
                      { label: 'Meal', val: showMeaning, set: setShowMeaning },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => t.set(!t.val)}
                      className={`h-10 px-3.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        t.val
                          ? 'bg-teal-700/15 border-teal-600 text-teal-500'
                          : darkBoard
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-300 text-slate-500'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBlurReading((b) => !b)}
                    className={`h-10 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      blurReading
                        ? 'bg-amber-600 text-white border-amber-600'
                        : darkBoard
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {blurReading ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    <span>{blurReading ? 'Metni Göster' : 'Ezber Testi (Gizle)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      toggleSpeak(
                        surahMode === 'step'
                          ? `${activeSurah.verses[verseIdx]?.reading ?? ''} ${
                              activeSurah.verses[verseIdx]?.meaning ?? ''
                            }`
                          : activeSurah.verses.map((v) => v.reading).join(' ')
                      )
                    }
                    className={`h-10 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      isSpeaking
                        ? 'bg-teal-700 text-white border-teal-700'
                        : darkBoard
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    <span>{isSpeaking ? 'Durdur' : 'Sesli Oku'}</span>
                  </button>

                  <div className="flex items-center border rounded-lg overflow-hidden border-current/15">
                    {([1, 2, 3] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setFontScale(sz)}
                        className={`h-10 px-3 text-xs font-mono font-semibold cursor-pointer ${
                          fontScale === sz
                            ? 'bg-teal-700 text-white'
                            : darkBoard
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {sz === 1 ? 'A' : sz === 2 ? 'A+' : 'A++'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Surah Display Canvas */}
            {surahMode === 'full' ? (
              <div className="space-y-3">
                {activeSurah.verses.map((v) => (
                  <div
                    key={v.number}
                    className={`rounded-2xl border p-6 sm:p-7 space-y-3 ${surfaceBg}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <span className="font-mono text-xs font-semibold text-teal-500 tabular-nums shrink-0 mt-1">
                        {v.number}. Bölüm
                      </span>
                      {showArabic && (
                        <p
                          className={`font-arabic text-right leading-loose transition-all ${
                            blurReading ? 'blur-md select-none hover:blur-none cursor-pointer' : ''
                          } ${
                            fontScale === 1
                              ? 'text-2xl'
                              : fontScale === 2
                              ? 'text-4xl'
                              : 'text-5xl'
                          }`}
                        >
                          {v.arabic}
                        </p>
                      )}
                    </div>
                    {showReading && (
                      <p
                        className={`font-medium transition-all ${
                          blurReading ? 'blur-md select-none hover:blur-none cursor-pointer' : ''
                        } ${
                          fontScale === 1
                            ? 'text-base'
                            : fontScale === 2
                            ? 'text-xl'
                            : 'text-2xl'
                        }`}
                      >
                        {v.reading}
                      </p>
                    )}
                    {showMeaning && (
                      <p
                        className={`${mutedText} ${
                          fontScale === 1
                            ? 'text-sm'
                            : fontScale === 2
                            ? 'text-base'
                            : 'text-lg'
                        }`}
                      >
                        {v.meaning}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              /* Step-by-Step Verse Flashcard Mode */
              <div className={`rounded-2xl border p-8 sm:p-12 text-center space-y-8 ${surfaceBg}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-teal-500 tabular-nums">
                    Ayet / Bölüm {verseIdx + 1} / {activeSurah.verses.length}
                  </span>
                  <span className={`text-sm ${mutedText}`}>
                    Sınıfça tekrar için gizle/göster butonunu kullanın
                  </span>
                </div>

                {activeSurah.verses[verseIdx] && (
                  <div className="py-4 space-y-6 max-w-4xl mx-auto">
                    {showArabic && (
                      <p
                        onClick={() => setBlurReading((b) => !b)}
                        className={`font-arabic text-center leading-loose cursor-pointer transition-all ${
                          blurReading ? 'blur-lg select-none' : ''
                        } ${
                          fontScale === 1
                            ? 'text-3xl'
                            : fontScale === 2
                            ? 'text-5xl'
                            : 'text-6xl'
                        }`}
                      >
                        {activeSurah.verses[verseIdx].arabic}
                      </p>
                    )}
                    {showReading && (
                      <p
                        onClick={() => setBlurReading((b) => !b)}
                        className={`font-display font-semibold cursor-pointer transition-all ${
                          blurReading ? 'blur-md select-none' : ''
                        } ${
                          fontScale === 1
                            ? 'text-xl'
                            : fontScale === 2
                            ? 'text-3xl'
                            : 'text-4xl'
                        }`}
                      >
                        {activeSurah.verses[verseIdx].reading}
                      </p>
                    )}
                    {showMeaning && (
                      <p className={`text-lg sm:text-xl ${mutedText}`}>
                        {activeSurah.verses[verseIdx].meaning}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-center gap-4 pt-4">
                  <button
                    type="button"
                    disabled={verseIdx === 0}
                    onClick={() => setVerseIdx((i) => Math.max(0, i - 1))}
                    className={`h-14 px-6 rounded-xl border text-base font-semibold inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer ${
                      darkBoard
                        ? 'border-slate-700 hover:bg-slate-800'
                        : 'border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <ChevronLeft className="w-5 h-5" />
                    <span>Önceki Ayet</span>
                  </button>
                  <button
                    type="button"
                    disabled={verseIdx >= activeSurah.verses.length - 1}
                    onClick={() =>
                      setVerseIdx((i) => Math.min(activeSurah.verses.length - 1, i + 1))
                    }
                    className="h-14 px-6 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-base font-semibold inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                  >
                    <span>Sonraki Ayet</span>
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: LIVE CLASSROOM ROLLCALL (+/- & RANDOM PICKER) ==================== */}
        {activeTab === 'rollcall' && (
          <div className="space-y-6">
            {/* Selector & Random Picker Bar */}
            <div
              className={`rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${surfaceBg}`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={rollClass?.id ?? ''}
                  onChange={(e) => {
                    setRollClassId(e.target.value);
                    setPickedStudentId(null);
                  }}
                  className={`h-12 px-4 rounded-xl border text-base font-semibold ${
                    darkBoard
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  {state.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Şube: {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={rollSurahId}
                  onChange={(e) => setRollSurahId(e.target.value)}
                  className={`h-12 px-4 rounded-xl border text-base font-semibold ${
                    darkBoard
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  {rollSurahs.map((s) => (
                    <option key={s.id} value={s.id}>
                      Sure: {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={runRandomPicker}
                disabled={rollStudents.length === 0 || isSpinning}
                className="h-12 px-6 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-base font-semibold inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <Dices className="w-5 h-5" />
                <span>{isSpinning ? 'Seçiliyor...' : 'Rastgele Öğrenci Seç (Kura)'}</span>
              </button>
            </div>

            {/* Picked Student Spotlight */}
            {pickedStudent && (
              <div
                className={`rounded-2xl border-2 border-teal-600 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 ${
                  darkBoard ? 'bg-teal-950/35' : 'bg-teal-50/70'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-teal-500">
                    Sıradaki Öğrenci · No {pickedStudent.schoolNo}
                  </p>
                  <h2 className="font-display text-3xl font-bold mt-1">
                    {pickedStudent.fullName}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {(
                    [
                      { st: 'plus', label: '+ Artı (Ezberledi)', cls: 'bg-emerald-700 hover:bg-emerald-600 text-white' },
                      { st: 'partial', label: '± Tekrar', cls: 'bg-amber-600 hover:bg-amber-500 text-white' },
                      { st: 'minus', label: '− Eksi', cls: 'bg-rose-700 hover:bg-rose-600 text-white' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.st}
                      type="button"
                      onClick={() => setMemorization(pickedStudent.id, rollSurahId, btn.st)}
                      className={`h-14 px-6 rounded-xl text-base font-semibold cursor-pointer ${btn.cls}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Large Touch-Friendly Student Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {rollStudents.map((stu) => {
                const status: MemorizationStatus =
                  stu.memorizations[rollSurahId]?.status ?? 'none';
                const meta = getMemorizationMeta(status);
                const isHighlighted = stu.id === pickedStudentId;

                return (
                  <div
                    key={stu.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${surfaceBg} ${
                      isHighlighted ? 'ring-2 ring-teal-500' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`font-mono text-xs tabular-nums ${mutedText}`}>
                          No: {stu.schoolNo}
                        </p>
                        <p className="font-display text-xl font-semibold truncate mt-0.5">
                          {stu.fullName}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-lg font-bold px-3 py-1 rounded-lg border shrink-0 ${meta.cellClass}`}
                      >
                        {meta.symbol} {meta.shortLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { st: 'plus', label: '+ Artı' },
                          { st: 'partial', label: '± Tekrar' },
                          { st: 'minus', label: '− Eksi' },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.st}
                          type="button"
                          onClick={() =>
                            setMemorization(
                              stu.id,
                              rollSurahId,
                              status === b.st ? 'none' : b.st
                            )
                          }
                          className={`h-11 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                            status === b.st
                              ? b.st === 'plus'
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : b.st === 'partial'
                                ? 'bg-amber-600 border-amber-600 text-white'
                                : 'bg-rose-700 border-rose-700 text-white'
                              : darkBoard
                              ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: INTERACTIVE FLASHCARDS & CLASSROOM QUIZ ==================== */}
        {activeTab === 'activity' && (
          <div className="space-y-6">
            <div
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${surfaceBg}`}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {([5, 6, 7, 8, 9] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`h-10 px-4 rounded-lg text-sm font-semibold cursor-pointer ${
                      selectedGrade === g
                        ? 'bg-teal-700 text-white'
                        : darkBoard
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {g}. Sınıf
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActivitySubTab('flashcards')}
                  className={`h-10 px-4 rounded-lg text-sm font-semibold cursor-pointer ${
                    activitySubTab === 'flashcards'
                      ? 'bg-teal-700 text-white'
                      : darkBoard
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Kavram Kartları
                </button>
                <button
                  type="button"
                  onClick={() => setActivitySubTab('quiz')}
                  className={`h-10 px-4 rounded-lg text-sm font-semibold cursor-pointer ${
                    activitySubTab === 'quiz'
                      ? 'bg-teal-700 text-white'
                      : darkBoard
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Sınıf İçi Hızlı Test
                </button>
              </div>
            </div>

            {activitySubTab === 'flashcards' && gradeCards[cardIdx] && (
              <div className="max-w-3xl mx-auto space-y-6">
                <button
                  type="button"
                  onClick={() => setCardFlipped((f) => !f)}
                  className={`w-full min-h-[320px] rounded-2xl border p-10 text-center flex flex-col items-center justify-center gap-5 transition-colors cursor-pointer ${surfaceBg}`}
                >
                  <p className="text-sm font-medium text-teal-500">
                    {gradeCards[cardIdx].grade}. Sınıf · {gradeCards[cardIdx].unitTitle} · Kart{' '}
                    {cardIdx + 1}/{gradeCards.length}
                  </p>
                  {!cardFlipped ? (
                    <>
                      <h2 className="font-display text-4xl sm:text-5xl font-bold">
                        {gradeCards[cardIdx].term}
                      </h2>
                      <p className={`text-base ${mutedText}`}>
                        İpucu: {gradeCards[cardIdx].hint}
                      </p>
                      <span className="text-xs font-medium text-teal-500 pt-2">
                        Açıklamayı görmek için karta dokunun
                      </span>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-semibold text-teal-500">
                        {gradeCards[cardIdx].term}
                      </p>
                      <p className="text-2xl sm:text-3xl leading-relaxed font-medium max-w-2xl">
                        {gradeCards[cardIdx].definition}
                      </p>
                      <span className={`text-xs pt-2 ${mutedText}`}>
                        Kavram yüzüne dönmek için tekrar dokunun
                      </span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIdx((i) => (i - 1 + gradeCards.length) % gradeCards.length);
                    }}
                    className={`h-12 px-5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                      darkBoard
                        ? 'border-slate-700 hover:bg-slate-800'
                        : 'border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Önceki Kart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIdx((i) => (i + 1) % gradeCards.length);
                    }}
                    className="h-12 px-5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Sonraki Kart</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {activitySubTab === 'quiz' && gradeQuestions[quizIdx] && (
              <div className={`max-w-4xl mx-auto rounded-2xl border p-8 space-y-6 ${surfaceBg}`}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-teal-500 font-semibold">
                    {gradeQuestions[quizIdx].grade}. Sınıf · {gradeQuestions[quizIdx].unitTitle}
                  </span>
                  <span className={`font-mono tabular-nums ${mutedText}`}>
                    Soru {quizIdx + 1} / {gradeQuestions.length}
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-snug">
                  {gradeQuestions[quizIdx].question}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {gradeQuestions[quizIdx].options.map((opt, idx) => {
                    const isAnswered = selectedOption !== null;
                    const isCorrect = idx === gradeQuestions[quizIdx].correctIndex;
                    const isPicked = idx === selectedOption;
                    const letters = ['A', 'B', 'C', 'D'];

                    let btnStyle = darkBoard
                      ? 'bg-slate-800 border-slate-700 hover:border-teal-500 text-slate-100'
                      : 'bg-slate-50 border-slate-200 hover:border-teal-600 text-slate-900';

                    if (isAnswered) {
                      if (isCorrect) {
                        btnStyle = 'bg-emerald-700 border-emerald-600 text-white';
                      } else if (isPicked && !isCorrect) {
                        btnStyle = 'bg-rose-700 border-rose-600 text-white';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedOption(idx)}
                        className={`p-5 rounded-xl border text-left text-lg font-medium flex items-start gap-3 transition-colors cursor-pointer ${btnStyle}`}
                      >
                        <span className="font-mono font-bold shrink-0">{letters[idx]})</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div
                    className={`p-4 rounded-xl border text-base ${
                      darkBoard
                        ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                        : 'bg-teal-50 border-teal-200 text-teal-950'
                    }`}
                  >
                    <strong>Açıklama:</strong> {gradeQuestions[quizIdx].explanation}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(null);
                      setQuizIdx((i) => (i - 1 + gradeQuestions.length) % gradeQuestions.length);
                    }}
                    className={`h-12 px-5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                      darkBoard
                        ? 'border-slate-700 hover:bg-slate-800'
                        : 'border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Önceki Soru</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(null);
                      setQuizIdx((i) => (i + 1) % gradeQuestions.length);
                    }}
                    className="h-12 px-5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Sonraki Soru</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
