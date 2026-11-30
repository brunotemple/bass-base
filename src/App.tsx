import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CloudProvider } from './cloud/CloudProvider';
import { Layout } from './components/Layout';
import { ProgressProvider } from './progress/ProgressContext';
import { AboutPage } from './pages/AboutPage';
import { CalendarPage } from './pages/CalendarPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';
import { PracticePage } from './pages/PracticePage';
import { SkillPage } from './pages/SkillPage';
import { TunerPage } from './pages/TunerPage';

/** Hash routing keeps the app working on any static host, including subfolders. */
export default function App() {
  return (
    <ProgressProvider>
      <CloudProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="learn/:skill" element={<SkillPage />} />
              <Route path="lesson/:lessonId" element={<LessonPage />} />
              <Route path="practice" element={<PracticePage />} />
              <Route path="explore" element={<ExplorerPage />} />
              <Route path="tuner" element={<TunerPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </CloudProvider>
    </ProgressProvider>
  );
}
