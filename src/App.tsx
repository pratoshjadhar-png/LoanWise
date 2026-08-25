import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/appStore';
import { NavBar } from './components/ui/NavBar';
import { AIAdvisor } from './components/advisor/AIAdvisor';
import { LandingPage } from './pages/LandingPage';
import { AnalysisFlow } from './pages/AnalysisFlow';
import { ResultsDashboard } from './pages/ResultsDashboard';

function AppShell() {
  return (
    <div style={{ minHeight: '100vh' }}>
      <NavBar />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/analyze" element={<AnalysisFlow />} />
        <Route path="/results" element={<ResultsDashboard />} />
        {/* Catch-all */}
        <Route path="*" element={<LandingPage />} />
      </Routes>
      {/* AI Advisor docked globally — available on all pages */}
      <AIAdvisor />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}
