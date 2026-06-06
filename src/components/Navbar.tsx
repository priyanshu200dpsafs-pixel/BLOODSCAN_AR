import React, { useState } from 'react';
import type { Page } from '../context/NavigationContext';
import { useNavigation } from '../context/NavigationContext';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon, Menu, X, Activity, Wifi, WifiOff } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { currentPage, navigateTo, user, logout, isOnline } = useNavigation();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (page: Page) => {
    navigateTo(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="glass-panel" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '70px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 2rem',
      zIndex: 1000,
      borderBottom: '1px solid var(--border-color)',
    }}>
      {/* Brand logo */}
      <div 
        onClick={() => handleNav('landing')} 
        style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
      >
        <div style={{
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 10px var(--accent-glow)'
        }}>
          <Activity size={20} color="#fff" className="animate-float" />
        </div>
        <span style={{ 
          fontFamily: 'var(--font-heading)', 
          fontWeight: 800, 
          fontSize: '1.4rem', 
          background: 'linear-gradient(120deg, var(--text-primary), var(--accent-primary))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.03em'
        }}>
          BloodScan AI
        </span>
      </div>

      {/* Desktop navigation */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }} className="desktop-only">
        {/* Connection status */}
        <div className={`badge ${isOnline ? 'badge-success' : 'badge-warning'}`} style={{ display: 'flex', gap: '0.35rem', padding: '0.35rem 0.65rem' }}>
          {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
          {isOnline ? 'Online' : 'Offline Mode'}
        </div>

        {currentPage === 'landing' && (
          <>
            <a href="#features" style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Features</a>
            <a href="#demo" style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-secondary)' }}>AR Scanner Demo</a>
            <a href="#testimonials" style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Impact</a>
          </>
        )}

        {/* Theme toggle */}
        <button 
          onClick={toggleTheme} 
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            padding: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {user ? (
          <>
            <button 
              className="btn btn-secondary" 
              onClick={() => handleNav('dashboard')}
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
            >
              Dashboard
            </button>
            <button 
              className="btn btn-glass" 
              onClick={logout}
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
            >
              Logout
            </button>
          </>
        ) : (
          <button 
            className="btn btn-primary" 
            onClick={() => handleNav('auth')}
            style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
          >
            Access Portal
          </button>
        )}
      </nav>

      {/* Mobile menu trigger */}
      <div style={{ display: 'none', alignItems: 'center', gap: '1rem' }} className="mobile-only-flex">
        <button 
          onClick={toggleTheme} 
          style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
          style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="glass-panel" style={{
          position: 'fixed',
          top: '70px',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '2rem',
          zIndex: 999,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div className={`badge ${isOnline ? 'badge-success' : 'badge-warning'}`} style={{ alignSelf: 'flex-start', display: 'flex', gap: '0.35rem' }}>
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            {isOnline ? 'Connected' : 'Offline Mode'}
          </div>

          {user ? (
            <>
              <button className="btn btn-secondary" onClick={() => handleNav('dashboard')} style={{ width: '100%', justifyContent: 'flex-start' }}>
                📊 Dashboard
              </button>
              <button className="btn btn-secondary" onClick={() => handleNav('scanner')} style={{ width: '100%', justifyContent: 'flex-start' }}>
                📷 AR Scanner
              </button>
              <button className="btn btn-secondary" onClick={() => handleNav('assistant')} style={{ width: '100%', justifyContent: 'flex-start' }}>
                💬 AI Health Assistant
              </button>
              <button className="btn btn-secondary" onClick={() => handleNav('history')} style={{ width: '100%', justifyContent: 'flex-start' }}>
                📋 Patient History
              </button>
              <button className="btn btn-secondary" onClick={() => handleNav('nearby')} style={{ width: '100%', justifyContent: 'flex-start' }}>
                📍 Nearby Clinics
              </button>
              {user.role === 'admin' && (
                <button className="btn btn-secondary" onClick={() => handleNav('admin')} style={{ width: '100%', justifyContent: 'flex-start' }}>
                  🛡️ Admin Console
                </button>
              )}
              <button className="btn btn-glass" onClick={() => { logout(); setMobileMenuOpen(false); }} style={{ width: '100%', marginTop: '1rem', color: 'var(--color-danger)' }}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} style={{ fontSize: '1.2rem', fontWeight: 600 }}>Features</a>
              <a href="#demo" onClick={() => setMobileMenuOpen(false)} style={{ fontSize: '1.2rem', fontWeight: 600 }}>Scanner Demo</a>
              <a href="#testimonials" onClick={() => setMobileMenuOpen(false)} style={{ fontSize: '1.2rem', fontWeight: 600 }}>Impact</a>
              <button className="btn btn-primary" onClick={() => handleNav('auth')} style={{ width: '100%', marginTop: '1rem' }}>
                Access Portal
              </button>
            </>
          )}
        </div>
      )}

      {/* Styled JSX for Responsive Navigation elements */}
      <style>{`
        .mobile-only-flex { display: none !important; }
        @media (max-width: 1024px) {
          .desktop-only { display: none !important; }
          .mobile-only-flex { display: flex !important; }
        }
      `}</style>
    </header>
  );
};
