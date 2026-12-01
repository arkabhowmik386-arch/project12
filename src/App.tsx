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

function parseInitialRoute(): { path: string; param?: string } {
  const params = new URLSearchParams(window.location.search);
  const qrPassport = params.get('passport') || params.get('batch');
  if (qrPassport) {
    return { path: 'passport', param: qrPassport.trim() };
  }

  const rawHash = window.location.hash.replace('#', '');
  const [hashPath, hashQuery] = rawHash.split('?');
  if (hashQuery) {
    const hParams = new URLSearchParams(hashQuery);
    const idParam = hParams.get('passport') || hParams.get('batch') || hParams.get('id');
    if (idParam) {
      return {
        path: hashPath && VALID_PATHS.includes(hashPath) ? hashPath : 'passport',
        param: idParam.trim(),
      };
    }
  }

  if (hashPath && VALID_PATHS.includes(hashPath)) {
    return { path: hashPath };
  }
  return { path: 'home' };
}

export function App() {
  const initial = parseInitialRoute();
  const [currentPath, setCurrentPath] = useState<string>(initial.path);
  const [currentParam, setCurrentParam] = useState<string | undefined>(initial.param);

  const handleNavigate = (path: string, param?: string) => {
    const normalized = VALID_PATHS.includes(path) ? path : 'home';
    setCurrentPath(normalized);
    setCurrentParam(param);
    if (window.location.search) {
      window.history.replaceState(null, '', `${window.location.pathname}#${normalized}`);
    } else {
      window.location.hash = normalized;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashChange = () => {
      const rawHash = window.location.hash.replace('#', '');
      const [hashPath, hashQuery] = rawHash.split('?');
      if (hashQuery) {
        const hParams = new URLSearchParams(hashQuery);
        const idParam = hParams.get('passport') || hParams.get('batch') || hParams.get('id');
        if (idParam) setCurrentParam(idParam.trim());
      }
      if (hashPath && VALID_PATHS.includes(hashPath)) {
        setCurrentPath(hashPath);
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
