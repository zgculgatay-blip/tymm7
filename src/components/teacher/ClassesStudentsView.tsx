import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Pencil,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { GradeLevel, Student } from '../../types/dkab';
import {
  calculateStudentAverage,
  getStudentMemorizationStats,
} from '../../utils/calculations';

interface ClassesStudentsViewProps {
  initialClassId?: string;
}

export function ClassesStudentsView({ initialClassId }: ClassesStudentsViewProps) {
  const {
    state,
    addClass,
    updateClassSurahs,
    deleteClass,
    addStudent,
    bulkAddStudents,
    updateStudent,
    deleteStudent,
    updateStudentGrades,
    addCustomSurah,
  } = useAppStore();

  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || state.classes[0]?.id || ''
  );
  const [subTab, setSubTab] = useState<'students' | 'grades' | 'surahs'>('students');
  const [showPasswords, setShowPasswords] = useState(false);

  // Modals
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showAddSurahModal, setShowAddSurahModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // New class form
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>(5);

  // Student form
  const [stuNo, setStuNo] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuUser, setStuUser] = useState('');
  const [stuPass, setStuPass] = useState('1234');
  const [stuError, setStuError] = useState<string | null>(null);

  // Bulk import form
  const [bulkText, setBulkText] = useState('');
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);

  // Custom Surah form
  const [surahTitle, setSurahTitle] = useState('');
  const [surahCategory, setSurahCategory] = useState<'Sure' | 'Dua'>('Sure');
  const [surahArabic, setSurahArabic] = useState('');
  const [surahReading, setSurahReading] = useState('');
  const [surahMeaning, setSurahMeaning] = useState('');

  useEffect(() => {
    if (initialClassId && state.classes.some((c) => c.id === initialClassId)) {
      setSelectedClassId(initialClassId);
    } else if (!state.classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(state.classes[0]?.id ?? '');
    }
  }, [initialClassId, state.classes, selectedClassId]);

  const activeClass = state.classes.find((c) => c.id === selectedClassId) ?? null;
  const classStudents = state.students
    .filter((s) => s.classId === selectedClassId)
    .sort((a, b) => a.schoolNo.localeCompare(b.schoolNo, 'tr', { numeric: true }));

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    const defaultSurahIds = state.surahs
      .filter((s) => s.recommendedGrades.includes(newClassGrade))
      .slice(0, 6)
      .map((s) => s.id);
    const id = addClass(newClassName, newClassGrade, defaultSurahIds);
    setSelectedClassId(id);
    setNewClassName('');
    setShowAddClassModal(false);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setStuError(null);
    if (!activeClass) return;

    if (editingStudent) {
      const res = updateStudent(editingStudent.id, {
        schoolNo: stuNo.trim(),
        fullName: stuName.trim(),
        username: stuUser.trim(),
        password: stuPass.trim(),
      });
      if (!res.ok) {
        setStuError(res.error ?? 'Güncellenemedi.');
        return;
      }
      setEditingStudent(null);
      setShowAddStudentModal(false);
    } else {
      const res = addStudent({
        classId: activeClass.id,
        schoolNo: stuNo.trim(),
        fullName: stuName.trim(),
        username: stuUser.trim() || stuNo.trim(),
        password: stuPass.trim() || '1234',
      });
      if (!res.ok) {
        setStuError(res.error ?? 'Eklenemedi.');
        return;
      }
      setStuNo('');
      setStuName('');
      setStuUser('');
      setStuPass('1234');
      setShowAddStudentModal(false);
    }
  };

  const openEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStuNo(student.schoolNo);
    setStuName(student.fullName);
    setStuUser(student.username);
    setStuPass(student.password);
    setStuError(null);
    setShowAddStudentModal(true);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !bulkText.trim()) return;
    const res = bulkAddStudents(activeClass.id, bulkText);
    setBulkNotice(`${res.added} öğrenci eklendi${res.skipped > 0 ? `, ${res.skipped} satır atlandı` : ''}.`);
    setBulkText('');
  };

  const toggleClassSurah = (surahId: string) => {
    if (!activeClass) return;
    const exists = activeClass.assignedSurahIds.includes(surahId);
    const next = exists
      ? activeClass.assignedSurahIds.filter((id) => id !== surahId)
      : [...activeClass.assignedSurahIds, surahId];
    updateClassSurahs(activeClass.id, next);
  };

  const handleAddCustomSurah = (e: React.FormEvent) => {
    e.preventDefault();
    if (!surahTitle.trim()) return;
    const id = addCustomSurah({
      title: surahTitle.trim(),
      category: surahCategory,
      recommendedGrades: activeClass ? [activeClass.grade] : [5, 6, 7, 8, 9],
      verseCount: 1,
      verses: [
        {
          number: 1,
          arabic: surahArabic.trim() || 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ',
          reading: surahReading.trim() || surahTitle.trim(),
          meaning: surahMeaning.trim() || 'Öğretmen tarafından eklenen sure/dua.',
        },
      ],
    });
    if (activeClass) {
      updateClassSurahs(activeClass.id, [...activeClass.assignedSurahIds, id]);
    }
    setSurahTitle('');
    setSurahArabic('');
    setSurahReading('');
    setSurahMeaning('');
    setShowAddSurahModal(false);
  };

  const handleGradeChange = (
    student: Student,
    field: 'exam1' | 'exam2' | 'performance1' | 'performance2' | 'project',
    raw: string
  ) => {
    const val = raw.trim() === '' ? null : Math.max(0, Math.min(100, Number(raw)));
    if (val !== null && Number.isNaN(val)) return;
    updateStudentGrades(student.id, {
      ...student.grades,
      [field]: val,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Şube Yönetimi · Öğrenci Hesapları ve Not Defteri
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Şubeler ve Öğrenci Listeleri
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddClassModal(true)}
          className="h-9 px-4 bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer no-print"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Yeni Şube Ekle</span>
        </button>
      </div>

      {/* Class Selector Bar */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        {state.classes.map((cls) => {
          const count = state.students.filter((s) => s.classId === cls.id).length;
          const active = cls.id === selectedClassId;
          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-sm font-semibold">{cls.name}</span>
              <span
                className={`text-xs ml-2 tabular-nums ${
                  active ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {count} öğrenci
              </span>
            </button>
          );
        })}
      </div>

      {!activeClass ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm text-slate-600 mb-4">
            Henüz kayıtlı şube bulunmuyor. Öğrenci listelerinizi oluşturmak için ilk şubenizi ekleyin.
          </p>
          <button
            type="button"
            onClick={() => setShowAddClassModal(true)}
            className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 cursor-pointer"
          >
            İlk Şubeyi Ekle
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Sub-Tab & Class Action Toolbar */}
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setSubTab('students')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  subTab === 'students'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Öğrenci Listesi & Şifreler</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('grades')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  subTab === 'grades'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Ders Notları</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('surahs')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  subTab === 'surahs'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Şube Sure Listesi ({activeClass.assignedSurahIds.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {subTab === 'students' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    className="h-8 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPasswords ? 'Şifreleri Gizle' : 'Şifreleri Göster'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswords(true);
                      setTimeout(() => window.print(), 100);
                    }}
                    className="h-8 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Şifre Listesi Yazdır</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBulkNotice(null);
                      setShowBulkModal(true);
                    }}
                    className="h-8 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Toplu Ekle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStudent(null);
                      setStuNo('');
                      setStuName('');
                      setStuUser('');
                      setStuPass('1234');
                      setStuError(null);
                      setShowAddStudentModal(true);
                    }}
                    className="h-8 px-3.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Öğrenci Ekle</span>
                  </button>
                </>
              )}
              {subTab === 'surahs' && (
                <button
                  type="button"
                  onClick={() => setShowAddSurahModal(true)}
                  className="h-8 px-3.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Özel Sure / Dua Ekle</span>
                </button>
              )}
            </div>
          </div>

          {/* SUB-TAB 1: STUDENT ROSTER & CREDENTIALS */}
          {subTab === 'students' && (
            <div className="overflow-x-auto">
              <div className="hidden print:block p-4 border-b border-slate-200">
                <h2 className="font-display text-lg font-bold">
                  {activeClass.name} Şubesi — Öğrenci Giriş Bilgileri Listesi
                </h2>
                <p className="text-xs text-slate-600">
                  Öğrenciler kendi kullanıcı adı ve şifreleri ile sisteme giriş yaparak sure ezber
                  durumlarını ve ders notlarını takip edebilirler.
                </p>
              </div>
              {classStudents.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-sm text-slate-600 mb-3">
                    {activeClass.name} şubesinde henüz öğrenci kaydı yok.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowBulkModal(true)}
                    className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 cursor-pointer"
                  >
                    Toplu Öğrenci Listesi Yapıştır
                  </button>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4 w-24">Okul No</th>
                      <th className="py-3 px-4">Adı Soyadı</th>
                      <th className="py-3 px-4">Öğrenci Kullanıcı Adı</th>
                      <th className="py-3 px-4">Şifre</th>
                      <th className="py-3 px-4 text-right">Ezber (+ / Toplam)</th>
                      <th className="py-3 px-4 text-right">Not Ort.</th>
                      <th className="py-3 px-4 text-right no-print">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {classStudents.map((stu) => {
                      const stats = getStudentMemorizationStats(stu, activeClass.assignedSurahIds);
                      const avg = calculateStudentAverage(stu.grades);
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                            {stu.schoolNo}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {stu.fullName}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700">
                            {stu.username}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700">
                            {showPasswords ? stu.password : '••••'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                            <span className="text-emerald-700 font-semibold">{stats.plus}</span>
                            <span className="text-slate-400"> / {stats.total}</span>
                            <span className="text-slate-500 ml-1.5">(%{stats.percent})</span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {avg !== null ? avg : '—'}
                          </td>
                          <td className="py-3 px-4 text-right no-print">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditStudent(stu)}
                                title="Öğrenciyi ve şifresini düzenle"
                                className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-md cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteStudent(stu.id)}
                                title="Öğrenciyi sil"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 no-print">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                  Öğrenciler bu kullanıcı adı ve şifrelerle giriş yaparak yalnızca kendi durumlarını görür.
                </span>
                <button
                  type="button"
                  onClick={() => deleteClass(activeClass.id)}
                  className="text-rose-600 hover:underline font-medium cursor-pointer"
                >
                  {activeClass.name} Şubesini Sil
                </button>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: GRADEBOOK */}
          {subTab === 'grades' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                    <th className="py-3 px-4 w-20">No</th>
                    <th className="py-3 px-4 min-w-[170px]">Öğrenci</th>
                    <th className="py-3 px-3 text-center w-24">1. Yazılı</th>
                    <th className="py-3 px-3 text-center w-24">2. Yazılı</th>
                    <th className="py-3 px-3 text-center w-24">Perf. 1</th>
                    <th className="py-3 px-3 text-center w-24">Perf. 2</th>
                    <th className="py-3 px-3 text-center w-24">Proje</th>
                    <th className="py-3 px-3 text-right w-20">Ort.</th>
                    <th className="py-3 px-4 min-w-[220px]">Öğrenciye Görünecek Not</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {classStudents.map((stu) => {
                    const avg = calculateStudentAverage(stu.grades);
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                          {stu.schoolNo}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {stu.fullName}
                        </td>
                        {(
                          ['exam1', 'exam2', 'performance1', 'performance2', 'project'] as const
                        ).map((field) => (
                          <td key={field} className="py-2 px-2 text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={stu.grades[field] ?? ''}
                              onChange={(e) => handleGradeChange(stu, field, e.target.value)}
                              placeholder="—"
                              className="w-16 h-8 text-center font-mono text-xs tabular-nums bg-white border border-slate-200 focus:border-teal-700 rounded-md focus:outline-none"
                            />
                          </td>
                        ))}
                        <td className="py-2.5 px-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {avg !== null ? avg : '—'}
                        </td>
                        <td className="py-2 px-4">
                          <input
                            type="text"
                            value={stu.grades.teacherComment}
                            onChange={(e) =>
                              updateStudentGrades(stu.id, {
                                ...stu.grades,
                                teacherComment: e.target.value,
                              })
                            }
                            placeholder="Değerlendirme notu yazın..."
                            className="w-full h-8 px-2.5 text-xs bg-white border border-slate-200 focus:border-teal-700 rounded-md focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* SUB-TAB 3: CLASS SURAH ASSIGNMENT */}
          {subTab === 'surahs' && (
            <div className="p-6">
              <p className="text-xs text-slate-600 mb-4">
                <strong>{activeClass.name}</strong> şubesinde ezber takibi yapılacak sure ve duaları
                işaretleyin. Seçtiğiniz sureler ezber matrisinde ve öğrencilerin kendi panellerinde
                otomatik olarak görünür.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.surahs.map((surah) => {
                  const checked = activeClass.assignedSurahIds.includes(surah.id);
                  const recommended = surah.recommendedGrades.includes(activeClass.grade);
                  return (
                    <button
                      key={surah.id}
                      type="button"
                      onClick={() => toggleClassSurah(surah.id)}
                      className={`p-3.5 rounded-xl border text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-teal-50/60 border-teal-600/50 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {surah.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {surah.category} · {surah.verseCount} bölüm
                          {recommended ? ` · ${activeClass.grade}. Sınıf önerisi` : ''}
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          checked
                            ? 'bg-teal-700 border-teal-700 text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Add Class */}
      {showAddClassModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">Yeni Şube Ekle</h2>
              <button
                type="button"
                onClick={() => setShowAddClassModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateClass} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sınıf Düzeyi</label>
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(Number(e.target.value) as GradeLevel)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm"
                >
                  {[5, 6, 7, 8, 9].map((g) => (
                    <option key={g} value={g}>
                      {g}. Sınıf
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Şube Adı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 5-C veya 7-A"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 cursor-pointer"
                >
                  Şubeyi Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Student */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {editingStudent ? 'Öğrenci Bilgilerini Düzenle' : `${activeClass?.name} — Öğrenci Ekle`}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddStudentModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Okul No</label>
                  <input
                    type="text"
                    required
                    value={stuNo}
                    onChange={(e) => {
                      setStuNo(e.target.value);
                      if (!editingStudent && !stuUser) setStuUser(e.target.value);
                    }}
                    placeholder="510"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ad Soyad</label>
                  <input
                    type="text"
                    required
                    value={stuName}
                    onChange={(e) => setStuName(e.target.value)}
                    placeholder="Örn: Zeynep Betül Kara"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Öğrenci Kullanıcı Adı
                  </label>
                  <input
                    type="text"
                    required
                    value={stuUser}
                    onChange={(e) => setStuUser(e.target.value)}
                    placeholder="Örn: 510"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Giriş Şifresi
                  </label>
                  <input
                    type="text"
                    required
                    value={stuPass}
                    onChange={(e) => setStuPass(e.target.value)}
                    placeholder="1234"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>
              {stuError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {stuError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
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

      {/* Modal: Bulk Import Students */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {activeClass?.name} — Toplu Öğrenci Listesi Ekle
              </h2>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleBulkSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Her satıra bir öğrenci gelecek şekilde e-Okul listenizi yapıştırın. Okul numarası
                otomatik kullanıcı adı olarak atanır (Örnek format:{' '}
                <code className="font-mono text-slate-800">512 - Ali Kerem Demir</code>).
              </p>
              <textarea
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'511 - Ayşe Nur Çetin\n512 - Mehmet Akif Polat\n513 - Fatma Zehra Kılıç'}
                className="w-full p-3 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:border-teal-700"
              />
              {bulkNotice && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  {bulkNotice}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Kapat
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 cursor-pointer"
                >
                  Listeyi İçeri Aktar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Custom Surah */}
      {showAddSurahModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Özel Sure veya Dua Ekle
              </h2>
              <button
                type="button"
                onClick={() => setShowAddSurahModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCustomSurah} className="p-5 space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Başlık</label>
                  <input
                    type="text"
                    required
                    value={surahTitle}
                    onChange={(e) => setSurahTitle(e.target.value)}
                    placeholder="Örn: Amenerrasulü veya Ezan Duası"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tür</label>
                  <select
                    value={surahCategory}
                    onChange={(e) => setSurahCategory(e.target.value as 'Sure' | 'Dua')}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="Sure">Sure</option>
                    <option value="Dua">Dua</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Arapça Metin</label>
                <textarea
                  rows={2}
                  value={surahArabic}
                  onChange={(e) => setSurahArabic(e.target.value)}
                  placeholder="Arapça metni yapıştırabilirsiniz (isteğe bağlı)"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-arabic"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Türkçe Okunuşu</label>
                <textarea
                  rows={2}
                  value={surahReading}
                  onChange={(e) => setSurahReading(e.target.value)}
                  placeholder="Türkçe okunuşunu yazın"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Türkçe Anlamı (Meali)</label>
                <textarea
                  rows={2}
                  value={surahMeaning}
                  onChange={(e) => setSurahMeaning(e.target.value)}
                  placeholder="Anlamını yazın"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSurahModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 cursor-pointer"
                >
                  Listeye Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
