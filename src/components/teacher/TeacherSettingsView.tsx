import React, { useRef, useState } from 'react';
import { Check, Download, RotateCcw, Upload } from 'lucide-react';
import { useAppStore } from '../../context/AppStore';

export function TeacherSettingsView() {
  const {
    state,
    updateTeacherProfile,
    exportStateJson,
    importStateJson,
    resetDemoData,
  } = useAppStore();

  const [fullName, setFullName] = useState(state.teacher.fullName);
  const [schoolName, setSchoolName] = useState(state.teacher.schoolName);
  const [academicYear, setAcademicYear] = useState(state.teacher.academicYear);
  const [username, setUsername] = useState(state.teacher.username);
  const [password, setPassword] = useState(state.teacher.password);
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    updateTeacherProfile({
      fullName: fullName.trim(),
      schoolName: schoolName.trim(),
      academicYear: academicYear.trim(),
      username: username.trim(),
      password: password.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExport = () => {
    const json = exportStateJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maarif-dkab-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice({
      ok: true,
      msg: 'Yedek dosyası indirildi. Akıllı tahtada veya başka cihazda "Yedek Yükle" ile açabilirsiniz.',
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStateJson(String(reader.result ?? ''));
      if (res.ok) {
        setBackupNotice({ ok: true, msg: 'Yedek dosyası başarıyla yüklendi.' });
      } else {
        setBackupNotice({ ok: false, msg: res.error ?? 'Dosya yüklenemedi.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-medium text-teal-700 mb-1">Hesap Güvenliği ve Veri Aktarımı</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Ayarlar ve Yedekleme
        </h1>
      </div>

      {/* Teacher Profile & Credentials */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Öğretmen Profili ve Giriş Bilgileri
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Öğretmen paneli ve akıllı tahta girişinde kullanacağınız kullanıcı adı ve şifreyi buradan güncelleyebilirsiniz.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Ad Soyad</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Okul Adı</label>
            <input
              type="text"
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Öğretmen Kullanıcı Adı
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Öğretmen Şifresi
            </label>
            <input
              type="text"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Eğitim Öğretim Yılı
            </label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              Bilgiler kaydedildi.
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg cursor-pointer"
          >
            Değişiklikleri Kaydet
          </button>
        </div>
      </form>

      {/* Backup & Smartboard Transfer */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Akıllı Tahta Aktarımı ve Yedekleme
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Tüm TYMM yıllık plan notlarınızı, şube öğrenci listelerinizi, sure ezber (+/-) kayıtlarınızı
            ve ders notlarınızı tek dosya olarak indirip okulunuzdaki akıllı tahtaya kolayca aktarabilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Tüm Verileri Yedekle (JSON İndir)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Yedek Dosyası Yükle</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setBackupNotice({ ok: true, msg: 'Varsayılan örnek sınıf ve plan verileri geri yüklendi.' });
            }}
            className="h-10 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Örnek Verileri Sıfırla</span>
          </button>
        </div>

        {backupNotice && (
          <p
            className={`text-xs rounded-lg px-3.5 py-2.5 border ${
              backupNotice.ok
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {backupNotice.msg}
          </p>
        )}
      </div>
    </div>
  );
}
