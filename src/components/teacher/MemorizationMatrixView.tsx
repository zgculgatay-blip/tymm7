import React, { useEffect, useState } from 'react';
import {
  Grid3X3,
  ListChecks,
  MessageSquareText,
  MonitorPlay,
  Search,
  X,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { MemorizationStatus } from '../../types/dkab';
import {
  getMemorizationMeta,
  getNextMemorizationStatus,
  getStudentMemorizationStats,
} from '../../utils/calculations';

interface MemorizationMatrixViewProps {
  initialClassId?: string;
  onOpenSmartboard: (options: { classId: string; surahId?: string }) => void;
}

export function MemorizationMatrixView({
  initialClassId,
  onOpenSmartboard,
}: MemorizationMatrixViewProps) {
  const { state, setMemorization } = useAppStore();
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || state.classes[0]?.id || ''
  );
  const [viewMode, setViewMode] = useState<'matrix' | 'quick'>('matrix');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickSurahId, setQuickSurahId] = useState<string>('');

  // Note modal state
  const [noteModal, setNoteModal] = useState<{
    studentId: string;
    studentName: string;
    surahId: string;
    surahTitle: string;
    status: MemorizationStatus;
    note: string;
  } | null>(null);

  useEffect(() => {
    if (initialClassId && state.classes.some((c) => c.id === initialClassId)) {
      setSelectedClassId(initialClassId);
    }
  }, [initialClassId, state.classes]);

  const activeClass = state.classes.find((c) => c.id === selectedClassId) ?? state.classes[0] ?? null;

  const assignedSurahs = activeClass
    ? activeClass.assignedSurahIds
        .map((id) => state.surahs.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
    : [];

  useEffect(() => {
    if (assignedSurahs.length > 0 && !assignedSurahs.some((s) => s.id === quickSurahId)) {
      setQuickSurahId(assignedSurahs[0].id);
    }
  }, [assignedSurahs, quickSurahId]);

  const students = activeClass
    ? state.students
        .filter((s) => s.classId === activeClass.id)
        .filter((s) => {
          const q = searchQuery.trim().toLowerCase();
          if (!q) return true;
          return (
            s.fullName.toLowerCase().includes(q) || s.schoolNo.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => a.schoolNo.localeCompare(b.schoolNo, 'tr', { numeric: true }))
    : [];

  const handleCellClick = (studentId: string, surahId: string, current: MemorizationStatus) => {
    const next = getNextMemorizationStatus(current);
    setMemorization(studentId, surahId, next);
  };

  const openNoteModal = (
    studentId: string,
    studentName: string,
    surahId: string,
    surahTitle: string
  ) => {
    const stu = state.students.find((s) => s.id === studentId);
    const rec = stu?.memorizations[surahId];
    setNoteModal({
      studentId,
      studentName,
      surahId,
      surahTitle,
      status: rec?.status ?? 'none',
      note: rec?.note ?? '',
    });
  };

  const saveNoteModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteModal) return;
    setMemorization(noteModal.studentId, noteModal.surahId, noteModal.status, noteModal.note.trim());
    setNoteModal(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Artı (+) · Tekrar (±) · Eksi (−) Takip Çizelgesi
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Sure ve Dua Ezber Takibi
          </h1>
        </div>

        {activeClass && (
          <button
            type="button"
            onClick={() =>
              onOpenSmartboard({
                classId: activeClass.id,
                surahId: quickSurahId || assignedSurahs[0]?.id,
              })
            }
            className="h-9 px-4 bg-white border border-slate-300 hover:border-teal-700 hover:text-teal-800 text-slate-800 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <MonitorPlay className="w-3.5 h-3.5 text-teal-700" />
            <span>Akıllı Tahtada Ezber Al</span>
          </button>
        )}
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Class Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {state.classes.map((cls) => (
              <button
                key={cls.id}
                type="button"
                onClick={() => setSelectedClassId(cls.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeClass?.id === cls.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls.name}
              </button>
            ))}
          </div>

          {/* Mode Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Matris Tablo</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('quick')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === 'quick'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Hızlı Ezber Alma</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Öğrenci adı veya okul no ara..."
            className="w-full h-9 pl-8 pr-3 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
          />
        </div>
      </div>

      {/* Explicit Semantic Legend (Dual-coded symbols + labels) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-mono font-bold inline-flex items-center justify-center">
              +
            </span>
            <span>Ezberledi (Artı)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded border border-amber-200 bg-amber-50 text-amber-800 font-mono font-bold inline-flex items-center justify-center">
              ±
            </span>
            <span>Kısmen / Tekrar Gerekli</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded border border-rose-200 bg-rose-50 text-rose-800 font-mono font-bold inline-flex items-center justify-center">
              −
            </span>
            <span>Ezberlemedi (Eksi)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded border border-slate-200 bg-white text-slate-400 font-mono font-bold inline-flex items-center justify-center">
              ·
            </span>
            <span>Henüz Alınmadı</span>
          </span>
        </div>
        <span className="text-slate-500">
          Hücreye tıklayarak + / ± / − değiştirin; not ikonu ile öğrenciye geri bildirim ekleyin.
        </span>
      </div>

      {/* VIEW 1: MATRIX TABLE */}
      {activeClass && viewMode === 'matrix' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {assignedSurahs.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-600">
              Bu şube için atanmış sure yok. Şubeler ekranından sure seçebilirsiniz.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                    <th className="py-3.5 px-4 sticky left-0 z-10 bg-slate-50 border-r border-slate-200 min-w-[220px]">
                      Öğrenci ({students.length})
                    </th>
                    {assignedSurahs.map((surah) => {
                      const plusCount = students.filter(
                        (s) => s.memorizations[surah.id]?.status === 'plus'
                      ).length;
                      return (
                        <th
                          key={surah.id}
                          className="py-3 px-2.5 text-center min-w-[116px] border-r border-slate-100 last:border-r-0"
                        >
                          <div className="font-semibold text-slate-900 truncate max-w-[112px] mx-auto">
                            {surah.title.replace(' Suresi', '').replace(' Duası', '')}
                          </div>
                          <div className="font-mono text-[11px] font-normal text-slate-500 mt-0.5 tabular-nums">
                            +{plusCount}/{students.length}
                          </div>
                        </th>
                      );
                    })}
                    <th className="py-3.5 px-4 text-right min-w-[100px] bg-slate-50 border-l border-slate-200">
                      Durum
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {students.map((stu) => {
                    const stats = getStudentMemorizationStats(stu, activeClass.assignedSurahIds);
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-2.5 px-4 sticky left-0 z-10 bg-white border-r border-slate-200">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-xs text-slate-500 w-8 shrink-0 tabular-nums">
                              {stu.schoolNo}
                            </span>
                            <span className="font-medium text-slate-900 truncate">
                              {stu.fullName}
                            </span>
                          </div>
                        </td>
                        {assignedSurahs.map((surah) => {
                          const rec = stu.memorizations[surah.id];
                          const status: MemorizationStatus = rec?.status ?? 'none';
                          const meta = getMemorizationMeta(status);
                          const hasNote = Boolean(rec?.note?.trim());

                          return (
                            <td
                              key={surah.id}
                              className="py-2 px-2 text-center border-r border-slate-100 last:border-r-0"
                            >
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleCellClick(stu.id, surah.id, status)}
                                  title={`${stu.fullName} · ${surah.title}: ${meta.fullLabel} (Değiştirmek için tıklayın)`}
                                  className={`w-12 h-9 rounded-lg border font-mono text-base font-bold transition-colors cursor-pointer flex items-center justify-center ${meta.cellClass}`}
                                >
                                  {meta.symbol}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openNoteModal(stu.id, stu.fullName, surah.id, surah.title)
                                  }
                                  title={hasNote ? `Not: ${rec?.note}` : 'Not / Detay ekle'}
                                  aria-label="Ezber notu ekle"
                                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                    hasNote
                                      ? 'text-teal-700 bg-teal-50 hover:bg-teal-100'
                                      : 'text-slate-300 hover:text-slate-600 hover:bg-slate-100'
                                  }`}
                                >
                                  <MessageSquareText className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums border-l border-slate-200">
                          <span className="font-semibold text-emerald-700">+{stats.plus}</span>
                          <span className="text-slate-400"> / {stats.total}</span>
                          <div className="text-[11px] text-slate-500">%{stats.percent}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: QUICK ORAL RECITATION MODE */}
      {activeClass && viewMode === 'quick' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Dinlenen Sure / Dua:</span>
              {assignedSurahs.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setQuickSurahId(s.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    quickSurahId === s.id
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {students.map((stu) => {
              const rec = stu.memorizations[quickSurahId];
              const status: MemorizationStatus = rec?.status ?? 'none';
              return (
                <div
                  key={stu.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-slate-500 w-10 shrink-0 tabular-nums">
                      {stu.schoolNo}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{stu.fullName}</p>
                      {rec?.updatedAt && (
                        <p className="text-xs text-slate-500">
                          Son güncelleme: {rec.updatedAt}
                          {rec.note ? ` · ${rec.note}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { st: 'plus', label: '+ Ezberledi', active: 'bg-emerald-700 text-white border-emerald-700' },
                        { st: 'partial', label: '± Tekrar', active: 'bg-amber-600 text-white border-amber-600' },
                        { st: 'minus', label: '− Eksi', active: 'bg-rose-700 text-white border-rose-700' },
                        { st: 'none', label: 'Temizle', active: 'bg-slate-800 text-white border-slate-800' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.st}
                        type="button"
                        onClick={() => setMemorization(stu.id, quickSurahId, btn.st)}
                        className={`h-9 px-3.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                          status === btn.st
                            ? btn.active
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const surahObj = state.surahs.find((s) => s.id === quickSurahId);
                        if (surahObj) {
                          openNoteModal(stu.id, stu.fullName, surahObj.id, surahObj.title);
                        }
                      }}
                      className="h-9 px-3 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>Not</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Note & Status Detail Modal */}
      {noteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {noteModal.studentName}
                </h2>
                <p className="text-xs text-slate-500">{noteModal.surahTitle} Ezber Değerlendirmesi</p>
              </div>
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveNoteModal} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">Durum Seçin</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'plus', label: '+ Ezberledi (Artı)' },
                      { key: 'partial', label: '± Tekrar Gerekli' },
                      { key: 'minus', label: '− Ezberlemedi (Eksi)' },
                      { key: 'none', label: '· Henüz Alınmadı' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setNoteModal({ ...noteModal, status: item.key })}
                      className={`py-2.5 px-3 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                        noteModal.status === item.key
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Öğretmen Geri Bildirim Notu (Öğrenci kendi ekranında görür)
                </label>
                <textarea
                  rows={3}
                  value={noteModal.note}
                  onChange={(e) => setNoteModal({ ...noteModal, note: e.target.value })}
                  placeholder="Örn: Tecvid kurallarına dikkat etti, 3. ayeti tekrar gözden geçirsin."
                  className="w-full p-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-teal-700"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setNoteModal(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
