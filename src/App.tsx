import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { HomePage } from './pages/HomePage';
import { InsightsPage } from './pages/InsightsPage';
import { ReaderAccountPage } from './pages/ReaderAccountPage';
import { ReaderForgotPasswordPage } from './pages/ReaderForgotPasswordPage';
import { ReaderLoginPage } from './pages/ReaderLoginPage';
import { ReaderRegisterPage } from './pages/ReaderRegisterPage';
import { ReaderResetPasswordPage } from './pages/ReaderResetPasswordPage';
import { UnsubscribePage } from './pages/UnsubscribePage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/insights/:slug" element={<ArticleDetailPage />} />

        {/* Reader Membership & Newsletter Routes */}
        <Route path="/reader/register" element={<ReaderRegisterPage />} />
        <Route path="/reader/login" element={<ReaderLoginPage />} />
        <Route path="/reader/forgot-password" element={<ReaderForgotPasswordPage />} />
        <Route path="/reader/reset-password" element={<ReaderResetPasswordPage />} />
        <Route path="/reader/account" element={<ReaderAccountPage />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />

        {/* Private Administrator Routes */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
