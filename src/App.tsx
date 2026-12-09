import React, { useState } from 'react';
import { AppStoreProvider, useAppStore } from './context/AppStore';
import { LoginScreen } from './components/LoginScreen';
import { TeacherLayout } from './components/teacher/TeacherLayout';
import {
  SmartboardLaunchOptions,
  SmartboardMode,
} from './components/smartboard/SmartboardMode';
import { StudentPortal } from './components/student/StudentPortal';

function AppShell() {
  const { session } = useAppStore();
  const [smartboardOptions, setSmartboardOptions] = useState<SmartboardLaunchOptions | null>(null);

  if (session.role === 'guest') {
    return (
      <LoginScreen
        onTeacherLoginSmartboard={() => setSmartboardOptions({ initialTab: 'lesson' })}
      />
    );
  }

  if (session.role === 'student') {
    return <StudentPortal />;
  }

  if (smartboardOptions !== null) {
    return (
      <SmartboardMode
        options={smartboardOptions}
        onExit={() => setSmartboardOptions(null)}
      />
    );
  }

  return (
    <TeacherLayout
      onOpenSmartboard={(opts) => setSmartboardOptions(opts ?? { initialTab: 'lesson' })}
    />
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <AppShell />
    </AppStoreProvider>
  );
}
