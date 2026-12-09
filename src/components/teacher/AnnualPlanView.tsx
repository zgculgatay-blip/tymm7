import React, { useMemo, useState } from 'react';
import {
  Check,
  MonitorPlay,
  Plus,
  Printer,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { GradeLevel } from '../../types/dkab';

interface AnnualPlanViewProps {
  onOpenSmartboard: (options: {
    grade: GradeLevel;
    weekNumber: number;
    surahId?: string;
  }) => void;
}

const GRADES: GradeLevel[] = [5, 6, 7, 8, 9];

export function AnnualPlanView({ onOpenSmartboard }: AnnualPlanViewProps) {
  const {
    state,
    togglePlanCompleted,
    updatePlanNote,
    addCustomPlanWeek,
    deletePlanWeek,
  } = useAppStore();

  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(5);
  const [termFilter, setTermFilter] = useState<'all' | 1 | 2>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Plan Form State
  const [newWeekNum, setNewWeekNum] = useState(11);
  const [newTerm, setNewTerm] = useState<1 | 2>(1);
  const [newDateRange, setNewDateRange] = useState('');
  const [newUnitNum, setNewUnitNum] = useState(1);
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newOutcomeCode, setNewOutcomeCode] = useState('DKAB.5.1.4');
  const [newOutcomeText, setNewOutcomeText] = useState('');
  const [newValues, setNewValues] = useState('Sorumluluk, Saygı');
  const [newSurahId, setNewSurahId] = useState('');

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.plans
      .filter((p) => p.grade === selectedGrade)
      .filter((p) => (termFilter === 'all' ? true : p.term === termFilter))
      .filter((p) => {
        if (!q) return true;
        return (
          p.topic.toLowerCase().includes(q) ||
          p.unitTitle.toLowerCase().includes(q) ||
          p.outcomes.some(
            (o) =>
              o.code.toLowerCase().includes(q) || o.text.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => a.weekNumber - b.weekNumber);
  }, [state.plans, selectedGrade, termFilter, searchQuery]);

  const gradeCompletedCount = filteredPlans.filter((p) => p.completed).length;

  const handleSaveNote = (planId: string) => {
    updatePlanNote(planId, noteDraft.trim());
    setEditingNoteId(null);
  };

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim() || !newUnitTitle.trim()) return;
    addCustomPlanWeek({
      grade: selectedGrade,
      term: newTerm,
      weekNumber: Number(newWeekNum) || 1,
      dateRange: newDateRange.trim() || `${newWeekNum}. Hafta`,
      unitNumber: Number(newUnitNum) || 1,
      unitTitle: newUnitTitle.trim(),
      topic: newTopic.trim(),
      outcomes: newOutcomeText.trim()
        ? [{ code: newOutcomeCode.trim() || `DKAB.${selectedGrade}`, text: newOutcomeText.trim() }]
        : [],
      values: newValues
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      relatedSurahId: newSurahId || undefined,
      completed: false,
      teacherNote: '',
    });
    setShowAddModal(false);
    setNewTopic('');
    setNewOutcomeText('');
    setNewDateRange('');
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Türkiye Yüzyılı Maarif Modeli (TYMM) · Hazır Müfredat
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Yıllık Plan ve Ders Kazanımları
          </h1>
        </div>
        <div className="flex items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Planı Yazdır</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setNewOutcomeCode(`DKAB.${selectedGrade}.1.1`);
              setShowAddModal(true);
            }}
            className="h-9 px-4 bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Hafta / Kazanım Ekle</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        {/* Grade Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGrade(g)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedGrade === g
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {g}. Sınıf
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Term Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'all', label: 'Tüm Yıl' },
                { key: 1, label: '1. Dönem' },
                { key: 2, label: '2. Dönem' },
              ] as const
            ).map((item) => (
              <button
                key={String(item.key)}
                type="button"
                onClick={() => setTermFilter(item.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  termFilter === item.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Konu, ünite veya kazanım ara..."
              className="w-full h-9 pl-8 pr-3 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
            />
          </div>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="flex items-center justify-between text-xs text-slate-600 px-1">
        <span>
          <strong className="text-slate-900">{selectedGrade}. Sınıf DKAB</strong> ·{' '}
          {filteredPlans.length} haftalık plan kaydı listeleniyor
        </span>
        <span className="font-mono tabular-nums">
          İşlenen: {gradeCompletedCount} / {filteredPlans.length}
        </span>
      </div>

      {/* Annual Plan Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredPlans.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 mb-3">
              Arama kriterlerine uygun yıllık plan satırı bulunamadı.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTermFilter('all');
              }}
              className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
            >
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredPlans.map((plan) => {
              const linkedSurah = plan.relatedSurahId
                ? state.surahs.find((s) => s.id === plan.relatedSurahId)
                : null;
              const isEditingNote = editingNoteId === plan.id;

              return (
                <div
                  key={plan.id}
                  className={`p-5 sm:p-6 transition-colors ${
                    plan.completed ? 'bg-slate-50/50' : 'bg-white'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start gap-4 lg:gap-6">
                    {/* Left Week & Status Column */}
                    <div className="lg:w-44 shrink-0 flex lg:flex-col items-center lg:items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {plan.weekNumber}. Hafta
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {plan.dateRange} · {plan.term}. Dönem
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePlanCompleted(plan.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          plan.completed
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{plan.completed ? 'İşlendi' : 'Planlandı'}</span>
                      </button>
                    </div>

                    {/* Center Content: Unit, Topic, TYMM Outcomes, Values */}
                    <div className="flex-1 min-w-0 space-y-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          Ünite {plan.unitNumber} · {plan.unitTitle}
                        </p>
                        <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 mt-0.5">
                          {plan.topic}
                        </h3>
                      </div>

                      {/* Learning Outcomes */}
                      {plan.outcomes.length > 0 && (
                        <div className="space-y-1.5">
                          {plan.outcomes.map((outcome) => (
                            <div
                              key={outcome.code + outcome.text}
                              className="text-sm text-slate-700 leading-relaxed flex items-baseline gap-2"
                            >
                              <span className="font-mono text-xs font-semibold text-teal-800 shrink-0 tabular-nums">
                                {outcome.code}
                              </span>
                              <span>{outcome.text}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Unboxed Metadata: Values & Linked Surah */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-1">
                        {plan.values.length > 0 && (
                          <span>
                            <strong className="font-medium text-slate-700">Değerler:</strong>{' '}
                            {plan.values.join(' · ')}
                          </span>
                        )}
                        {linkedSurah && (
                          <>
                            <span aria-hidden="true">/</span>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenSmartboard({
                                  grade: plan.grade,
                                  weekNumber: plan.weekNumber,
                                  surahId: linkedSurah.id,
                                })
                              }
                              className="text-teal-700 hover:underline font-medium cursor-pointer"
                            >
                              Bağlı Sure/Dua: {linkedSurah.title}
                            </button>
                          </>
                        )}
                      </div>

                      {/* Teacher Note Area */}
                      {isEditingNote ? (
                        <div className="pt-2 space-y-2 no-print">
                          <textarea
                            rows={2}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Bu hafta için ders içi etkinlik, ödev veya materyal notunuzu yazın..."
                            className="w-full p-2.5 text-xs bg-white border border-teal-600 rounded-lg text-slate-900 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveNote(plan.id)}
                              className="px-3 py-1.5 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 cursor-pointer"
                            >
                              Notu Kaydet
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              İptal
                            </button>
                          </div>
                        </div>
                      ) : plan.teacherNote ? (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                          <strong className="text-slate-800 font-medium">Öğretmen Notu:</strong>{' '}
                          {plan.teacherNote}
                        </p>
                      ) : null}
                    </div>

                    {/* Right Action Controls */}
                    <div className="flex lg:flex-col items-center lg:items-end gap-2 shrink-0 no-print">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSmartboard({
                            grade: plan.grade,
                            weekNumber: plan.weekNumber,
                            surahId: plan.relatedSurahId,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-teal-700 hover:text-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />
                        <span>Tahtada Aç</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(plan.id);
                            setNoteDraft(plan.teacherNote);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <StickyNote className="w-3.5 h-3.5" />
                          <span>{plan.teacherNote ? 'Notu Düzenle' : 'Not Ekle'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePlanWeek(plan.id)}
                          title="Plan satırını sil"
                          aria-label="Plan satırını sil"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Custom Week / Outcome Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {selectedGrade}. Sınıf İçin Yeni Plan Satırı Ekle
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddPlan} className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Hafta No</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    required
                    value={newWeekNum}
                    onChange={(e) => setNewWeekNum(Number(e.target.value))}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Dönem</label>
                  <select
                    value={newTerm}
                    onChange={(e) => setNewTerm(Number(e.target.value) as 1 | 2)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value={1}>1. Dönem</option>
                    <option value={2}>2. Dönem</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tarih Aralığı</label>
                  <input
                    type="text"
                    placeholder="Örn: 10 - 14 Kasım"
                    value={newDateRange}
                    onChange={(e) => setNewDateRange(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ünite No</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newUnitNum}
                    onChange={(e) => setNewUnitNum(Number(e.target.value))}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ünite Adı</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Namaz"
                    value={newUnitTitle}
                    onChange={(e) => setNewUnitTitle(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ders Konusu</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Namazın Kılınışı ve Rükünleri"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kazanım Kodu</label>
                  <input
                    type="text"
                    value={newOutcomeCode}
                    onChange={(e) => setNewOutcomeCode(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Öğrenme Çıktısı (Kazanım)
                  </label>
                  <input
                    type="text"
                    placeholder="Kazanım metnini girin..."
                    value={newOutcomeText}
                    onChange={(e) => setNewOutcomeText(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    TYMM Değerleri (virgülle ayırın)
                  </label>
                  <input
                    type="text"
                    value={newValues}
                    onChange={(e) => setNewValues(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    İlişkili Sure / Dua (İsteğe bağlı)
                  </label>
                  <select
                    value={newSurahId}
                    onChange={(e) => setNewSurahId(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="">Seçilmedi</option>
                    {state.surahs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg cursor-pointer"
                >
                  Plana Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
