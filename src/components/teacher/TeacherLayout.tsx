import React, { useState } from 'react';
import {
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../../context/AppStore';
import { TeacherOverview } from './TeacherOverview';
import { AnnualPlanView } from './AnnualPlanView';
import { ClassesStudentsView } from './ClassesStudentsView';
import { MemorizationMatrixView } from './MemorizationMatrixView';
import { TeacherSettingsView } from './TeacherSettingsView';
import { SmartboardLaunchOptions } from '../smartboard/SmartboardMode';

type TeacherTab = 'overview' | 'plans' | 'classes' | 'memorization' | 'settings';

interface TeacherLayoutProps {
  onOpenSmartboard: (options?: SmartboardLaunchOptions) => void;
}

const NAV_ITEMS: { id: TeacherTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'plans', label: 'TYMM Yıllık Plan', icon: CalendarRange },
  { id: 'memorization', label: 'Sure Ezber (+/-)', icon: ClipboardCheck },
  { id: 'classes', label: 'Şubeler ve Notlar', icon: Users },
  { id: 'settings', label: 'Ayarlar & Yedek', icon: Settings },
];

export function TeacherLayout({ onOpenSmartboard }: TeacherLayoutProps) {
  const { state, logout } = useAppStore();
  const [activeTab, setActiveTab] = useState<TeacherTab>('overview');
  const [focusedClassId, setFocusedClassId] = useState<string | undefined>(undefined);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavigate = (tab: Exclude<TeacherTab, 'overview'>, classId?: string) => {
    if (classId) setFocusedClassId(classId);
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const currentNav = NAV_ITEMS.find((i) => i.id === activeTab);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 shrink-0 no-print">
        <div className="h-16 px-6 border-b border-slate-200 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Maarif DKAB
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="px-1">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {state.teacher.fullName}
            </p>
            <p className="text-xs text-slate-500 truncate">{state.teacher.branch}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Oturumu Kapat</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col shadow-xl z-10">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-slate-900">Maarif DKAB</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-teal-50 text-teal-900'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={logout}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Oturumu Kapat</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Breadcrumb + Single Primary Action) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Menüyü aç"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 hidden sm:inline">Öğretmen Paneli</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNav?.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenSmartboard()}
            className="h-9 px-4 bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MonitorPlay className="w-4 h-4" />
            <span>Akıllı Tahta Modu</span>
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'overview' && (
            <TeacherOverview
              onNavigate={handleNavigate}
              onOpenSmartboard={(opts) => onOpenSmartboard(opts)}
            />
          )}
          {activeTab === 'plans' && (
            <AnnualPlanView
              onOpenSmartboard={(opts) =>
                onOpenSmartboard({
                  grade: opts.grade,
                  weekNumber: opts.weekNumber,
                  surahId: opts.surahId,
                  initialTab: opts.surahId ? 'surah' : 'lesson',
                })
              }
            />
          )}
          {activeTab === 'classes' && (
            <ClassesStudentsView initialClassId={focusedClassId} />
          )}
          {activeTab === 'memorization' && (
            <MemorizationMatrixView
              initialClassId={focusedClassId}
              onOpenSmartboard={(opts) =>
                onOpenSmartboard({
                  classId: opts.classId,
                  surahId: opts.surahId,
                  initialTab: 'rollcall',
                })
              }
            />
          )}
          {activeTab === 'settings' && <TeacherSettingsView />}
        </main>
      </div>
    </div>
  );
}
