/**
 * App.tsx — Root component for LOANLY / LoanWise
 * Code-split routes, ErrorBoundary, global layout, and AppStore provider.
 */

import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/appStore';
import { NavBar } from './components/ui/NavBar';
import { AIAdvisor } from './components/advisor/AIAdvisor';

const LandingPage = lazy(() => import('./pages/LandingPage').then(m => ({ default: m.LandingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const LoanDirectoryPage = lazy(() => import('./pages/LoanDirectoryPage').then(m => ({ default: m.LoanDirectoryPage })));
const CompareWorkspacePage = lazy(() => import('./pages/CompareWorkspacePage').then(m => ({ default: m.CompareWorkspacePage })));
const LoanXRayPage = lazy(() => import('./pages/LoanXRayPage').then(m => ({ default: m.LoanXRayPage })));
const CalculatorsPage = lazy(() => import('./pages/CalculatorsPage').then(m => ({ default: m.CalculatorsPage })));
const LifeSimulatorPage = lazy(() => import('./pages/LifeSimulatorPage').then(m => ({ default: m.LifeSimulatorPage })));
const HealthAndNegotiationPage = lazy(() => import('./pages/HealthAndNegotiationPage').then(m => ({ default: m.HealthAndNegotiationPage })));
const AnalysisFlow = lazy(() => import('./pages/AnalysisFlow').then(m => ({ default: m.AnalysisFlow })));
const ResultsDashboard = lazy(() => import('./pages/ResultsDashboard').then(m => ({ default: m.ResultsDashboard })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <NavBar />
        <AIAdvisor />
        <Suspense fallback={<div style={{ padding: 100, textAlign: 'center', fontFamily: 'IBM Plex Mono' }}>Loading LOANLY Intelligence Platform...</div>}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/directory" element={<LoanDirectoryPage />} />
            <Route path="/compare" element={<CompareWorkspacePage />} />
            <Route path="/xray" element={<LoanXRayPage />} />
            <Route path="/calculators" element={<CalculatorsPage />} />
            <Route path="/simulator" element={<LifeSimulatorPage />} />
            <Route path="/health" element={<HealthAndNegotiationPage />} />
            <Route path="/analyze" element={<AnalysisFlow />} />
            <Route path="/results" element={<ResultsDashboard />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
