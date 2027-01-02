import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { useMe, useSetupStatus } from './api/session.js';
import { ItemPanel } from './components/ItemPanel.js';
import { Layout } from './components/Layout.js';
import { useBackground } from './components/panel.js';
import { ChangePasswordPage } from './pages/ChangePasswordPage.js';
import { HomePage } from './pages/HomePage.js';
import { ItemTypesPage } from './pages/ItemTypesPage.js';
import { ItemPage } from './pages/ItemPage.js';
import { NotificationsPage } from './pages/NotificationsPage.js';
import { ProjectPage } from './pages/ProjectPage.js';
import { ProjectSettingsPage } from './pages/ProjectSettingsPage.js';
import { ReportsPage } from './pages/ReportsPage.js';
import { SetupPage } from './pages/SetupPage.js';
import { SignInPage } from './pages/SignInPage.js';
import { SprintsPage } from './pages/SprintsPage.js';
import { UsersPage } from './pages/UsersPage.js';
import { t } from './i18n.js';

export function App() {
  const setup = useSetupStatus();
  const me = useMe();
  const navigate = useNavigate();
  const location = useLocation();
  const background = useBackground();

  if (setup.isPending || me.isPending) return <Notice>{t('common.loading')}</Notice>;
  if (!setup.data || me.data === undefined) return <Notice>{t('app.unreachable')}</Notice>;

  if (setup.data.required) return <SetupPage />;
  if (!me.data) return <SignInPage organisationName={setup.data.organisationName} />;
  if (me.data.mustChangePassword) return <ChangePasswordPage temporary />;

  return (
    <Layout me={me.data} organisationName={setup.data.organisationName}>
      {/* while an item is open in the panel, the page behind it stays as it was */}
      <Routes location={background ?? location}>
        <Route path="/" element={<HomePage me={me.data} />} />
        <Route path="/projects/:key" element={<ProjectPage />} />
        <Route path="/projects/:key/settings" element={<ProjectSettingsPage />} />
        <Route path="/projects/:key/sprints" element={<SprintsPage />} />
        <Route path="/projects/:key/reports" element={<ReportsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/items/:itemKey" element={<ItemPage />} />
        {me.data.role === 'ADMIN' && <Route path="/people" element={<UsersPage me={me.data} />} />}
        {me.data.role === 'ADMIN' && <Route path="/item-types" element={<ItemTypesPage />} />}
        <Route path="/password" element={<ChangePasswordPage onChanged={() => navigate('/')} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {background && <ItemPanel background={background} />}
    </Layout>
  );
}

function Notice({ children }: { children: string }) {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <output>{children}</output>
    </main>
  );
}
