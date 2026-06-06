import React from 'react';
import { useNavigation } from './context/NavigationContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './pages/LandingPage';
import { Auth } from './pages/Auth';
import { Dashboard } from './pages/Dashboard';
import { Scanner } from './pages/Scanner';
import { Assistant } from './pages/Assistant';
import { PatientHistory } from './pages/PatientHistory';
import { NearbyCenters } from './pages/NearbyCenters';
import { AdminPanel } from './pages/AdminPanel';

export const App: React.FC = () => {
  const { currentPage, user, navigateTo } = useNavigation();

  // Helper to render the active page component
  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return <LandingPage />;
      case 'auth':
        return <Auth />;
      case 'dashboard':
        return <Dashboard />;
      case 'scanner':
        return <Scanner />;
      case 'assistant':
        return <Assistant />;
      case 'history':
        return <PatientHistory />;
      case 'nearby':
        return <NearbyCenters />;
      case 'admin':
        return <AdminPanel />;
      default:
        return <LandingPage />;
    }
  };

  // Define if the screen uses the dashboard frame layout (Sidebar + main content offset)
  const isDashboardLayout = 
    currentPage !== 'landing' && 
    currentPage !== 'auth';

  // Protect dashboard routes (redirect unauthorized visitors to login)
  React.useEffect(() => {
    if (isDashboardLayout && !user) {
      navigateTo('auth');
    }
  }, [currentPage, user, isDashboardLayout, navigateTo]);

  return (
    <div className="app-layout">
      {/* Global glassmorphic Navbar header */}
      <Navbar />

      {/* Main viewport frame layout */}
      {isDashboardLayout ? (
        <div className="dashboard-container">
          {/* Dashboard Left side navigation */}
          <Sidebar />

          {/* Main clinical workspace */}
          <main className="main-content">
            {renderPage()}
          </main>
        </div>
      ) : (
        /* Full width landing/auth views */
        <div className="fullscreen-content">
          {renderPage()}
        </div>
      )}
    </div>
  );
};
export default App;
