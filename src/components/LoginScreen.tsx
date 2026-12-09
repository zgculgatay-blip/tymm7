import React, { useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  MonitorPlay,
  User,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';

const HERO_IMAGE = '/src/assets/images/login_iznik_architecture_1796806973749.jpg';

interface LoginScreenProps {
  onTeacherLoginSmartboard?: () => void;
}

export function LoginScreen({ onTeacherLoginSmartboard }: LoginScreenProps) {
  const { state, loginTeacher, loginStudent } = useAppStore();
  const [roleTab, setRoleTab] = useState<'teacher' | 'student'>('teacher');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent, openSmartboard = false) => {
    e.preventDefault();
    setError(null);
    const res =
      roleTab === 'teacher'
        ? loginTeacher(username, password)
        : loginStudent(username, password);

    if (!res.ok) {
      setError(res.error ?? 'Giriş yapılamadı.');
      return;
    }
    if (roleTab === 'teacher' && openSmartboard && onTeacherLoginSmartboard) {
      onTeacherLoginSmartboard();
    }
  };

  const quickFillTeacher = () => {
    setRoleTab('teacher');
    setUsername(state.teacher.username);
    setPassword(state.teacher.password);
    setError(null);
  };

  const sampleStudent = state.students[0];
  const quickFillStudent = () => {
    if (!sampleStudent) return;
    setRoleTab('student');
    setUsername(sampleStudent.username);
    setPassword(sampleStudent.password);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Architectural Editorial Column */}
      <div className="relative lg:w-[46%] xl:w-[48%] min-h-[260px] lg:min-h-screen bg-slate-900 overflow-hidden flex flex-col justify-between">
        {!imgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="Anadolu medrese kemeri ve İznik çinisi mimari detayı"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/30" />

        <div className="relative z-10 p-8 lg:p-12 flex items-center justify-between">
          <div className="flex items-center gap-3 text-white">
            <div className="w-10 h-10 rounded-lg bg-teal-700/90 border border-white/15 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">
              Maarif DKAB
            </span>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-200/90">
            {state.teacher.academicYear} Eğitim Öğretim Yılı
          </span>
        </div>

        <div className="relative z-10 p-8 lg:p-12 max-w-xl">
          <p className="text-xs font-medium tracking-wide text-teal-200 mb-3">
            Türkiye Yüzyılı Maarif Modeli · Din Kültürü ve Ahlak Bilgisi
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-white leading-tight mb-4">
            Yıllık plan, sure ezber takibi ve akıllı tahta tek çatı altında.
          </h1>
          <p className="text-sm lg:text-base text-slate-200 leading-relaxed mb-6">
            5–9. sınıf TYMM öğrenme çıktıları, şube bazlı öğrenci listeleri, artı-eksi sure ezber
            çizelgesi ve etkileşimli sınıf tahtası ile derslerinizi düzenli yönetin.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 border-t border-white/15 pt-4">
            <span>{state.plans.length} Hazır TYMM Haftalık Plan</span>
            <span aria-hidden="true">·</span>
            <span>{state.surahs.length} Sure ve Dua Metni</span>
            <span aria-hidden="true">·</span>
            <span>{state.classes.length} Şube / {state.students.length} Öğrenci</span>
          </div>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-xs font-medium text-teal-700 mb-2">
              {state.teacher.schoolName}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Sisteme Giriş Yap
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Öğretmen paneline veya öğrenci sure-not takip ekranına kendi bilgilerinizle erişin.
            </p>
          </div>

          {/* Role Switcher */}
          <div
            role="tablist"
            aria-label="Giriş rolü seçimi"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'teacher'}
              onClick={() => {
                setRoleTab('teacher');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                roleTab === 'teacher'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Öğretmen Girişi</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'student'}
              onClick={() => {
                setRoleTab('student');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                roleTab === 'student'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Öğrenci Girişi</span>
            </button>
          </div>

          <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {roleTab === 'teacher' ? 'Öğretmen Kullanıcı Adı' : 'Öğrenci Kullanıcı Adı (Okul No)'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={roleTab === 'teacher' ? 'Örn: ogretmen' : 'Örn: 501'}
                  className="w-full h-11 pl-10 pr-4 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Şifre
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Şifrenizi girin"
                  className="w-full h-11 pl-10 pr-11 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700 rounded-md"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5"
              >
                {error}
              </div>
            )}

            <div className="pt-1 space-y-2.5">
              <button
                type="submit"
                className="w-full h-11 bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                {roleTab === 'teacher' ? 'Öğretmen Paneline Giriş Yap' : 'Öğrenci Portalına Giriş Yap'}
              </button>

              {roleTab === 'teacher' && (
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  className="w-full h-11 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MonitorPlay className="w-4 h-4 text-teal-700" />
                  <span>Doğrudan Akıllı Tahta Modunda Aç</span>
                </button>
              )}
            </div>
          </form>

          {/* Demo / Default Credentials Helper */}
          <div className="mt-8 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-3">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Hızlı Giriş Bilgileri (Ayarlar’dan değiştirilebilir)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={quickFillTeacher}
                className="text-left p-3 rounded-lg bg-white border border-slate-200 hover:border-teal-600/50 transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900">Öğretmen Hesabı</p>
                <p className="text-xs font-mono text-slate-600 mt-0.5 tabular-nums">
                  {state.teacher.username} / {state.teacher.password}
                </p>
              </button>
              {sampleStudent && (
                <button
                  type="button"
                  onClick={quickFillStudent}
                  className="text-left p-3 rounded-lg bg-white border border-slate-200 hover:border-teal-600/50 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    Öğrenci ({sampleStudent.fullName})
                  </p>
                  <p className="text-xs font-mono text-slate-600 mt-0.5 tabular-nums">
                    {sampleStudent.username} / {sampleStudent.password}
                  </p>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
