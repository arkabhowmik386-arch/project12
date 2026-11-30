import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { FarmerPortalPage } from './pages/FarmerPortalPage';
import { FarmManagementPage } from './pages/FarmManagementPage';
import { PassportPage } from './pages/PassportPage';
import { LabPage } from './pages/LabPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExporterPage } from './pages/ExporterPage';

const VALID_PATHS = ['home', 'farmer', 'farms', 'passport', 'lab', 'dashboard', 'exporter'];

export function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('batch')) return 'passport';
    const hash = window.location.hash.replace('#', '');
    if (hash && VALID_PATHS.includes(hash)) return hash;
    return 'home';
  });

  const [currentParam, setCurrentParam] = useState<string | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('batch') || undefined;
  });

  const handleNavigate = (path: string, param?: string) => {
    const normalized = VALID_PATHS.includes(path) ? path : 'home';
    setCurrentPath(normalized);
    setCurrentParam(param);
    window.location.hash = normalized;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && VALID_PATHS.includes(hash)) {
        setCurrentPath(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const renderPage = () => {
    switch (currentPath) {
      case 'farmer':
        return <FarmerPortalPage onNavigate={handleNavigate} />;
      case 'farms':
        return <FarmManagementPage onNavigate={handleNavigate} />;
      case 'passport':
        return <PassportPage initialBatchId={currentParam} onNavigate={handleNavigate} />;
      case 'lab':
        return <LabPage onNavigate={handleNavigate} />;
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'exporter':
        return <ExporterPage onNavigate={handleNavigate} />;
      case 'home':
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#edfdf5] text-[#101e1a]">
      <Navbar currentPath={currentPath} onNavigate={handleNavigate} />
      <main className="w-full pt-20 flex-1 bg-surface">
        {renderPage()}
      </main>
      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default App;
