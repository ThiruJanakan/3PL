import React, { useState, useEffect } from 'react';
import { Sparkles, Menu, LogOut } from 'lucide-react';
import api from './utils/api';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Movements from './components/Movements';
import Providers from './components/Providers';
import Reports from './components/Reports';
import Profile from './components/Profile';
import Login from './components/Login';
import OfflineNotice from './components/OfflineNotice';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dash');
  const [navOpen, setNavOpen] = useState(false);
  
  // Data lists
  const [providers, setProviders] = useState([]);
  const [movements, setMovements] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Offline, PWA & Toast states
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(
    localStorage.getItem('tpl_space_install_dismissed') === 'true'
  );
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    // Dismiss after 3 seconds
    setTimeout(() => {
      setToast(prev => {
        if (prev && prev.message === message) return null;
        return prev;
      });
    }, 3000);
  };

  // 1. Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('tpl_space_token');
      const userStr = localStorage.getItem('tpl_space_user');
      
      if (token && userStr) {
        try {
          const res = await api.get('/api/auth/me');
          setCurrentUser(res.data.user);
          setIsAuthenticated(true);
        } catch (err) {
          console.error("Session verification failed:", err);
          handleLogout();
        }
      }
    };
    checkAuth();

    const handleAuthExpired = () => {
      handleLogout();
    };
    window.addEventListener('auth-expired', handleAuthExpired);
    return () => window.removeEventListener('auth-expired', handleAuthExpired);
  }, []);

  // 2. Fetch data once authenticated
  const refreshData = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [resProv, resMove, resSett] = await Promise.all([
        api.get('/api/providers'),
        api.get('/api/movements'),
        api.get('/api/settings')
      ]);
      setProviders(resProv.data);
      setMovements(resMove.data);
      setSettings(resSett.data);
    } catch (err) {
      console.error("Failed to load inventory data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshData();
    }
  }, [isAuthenticated]);

  // Mobile drawer: lock body scroll and close on Escape while open
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setNavOpen(false); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [navOpen]);

  // 3. Online status listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 4. PWA Installation triggers
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const triggerInstall = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted the install prompt');
      } else {
        console.log('User dismissed the install prompt');
      }
      setInstallPrompt(null);
    });
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  // Keep user state + cached user in sync after a profile update
  const handleUserUpdate = (updatedUser) => {
    setCurrentUser((prev) => {
      const merged = { ...prev, ...updatedUser };
      localStorage.setItem('tpl_space_user', JSON.stringify(merged));
      return merged;
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('tpl_space_token');
    localStorage.removeItem('tpl_space_user');
    setCurrentUser(null);
    setIsAuthenticated(false);
    setActiveTab('dash');
    setProviders([]);
    setMovements([]);
    setSettings(null);
  };

  // If not logged in, render the login page
  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Active view router
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dash':
        return <Dashboard providers={providers} movements={movements} />;
      case 'move':
        return (
          <Movements 
            providers={providers} 
            movements={movements} 
            onRefreshData={refreshData} 
            showToast={showToast}
          />
        );
      case 'prov':
        return (
          <Providers 
            providers={providers} 
            movements={movements} 
            settings={settings}
            onRefreshData={refreshData} 
            showToast={showToast}
          />
        );
      case 'rep':
        return <Reports providers={providers} movements={movements} settings={settings} />;
      case 'profile':
        return (
          <Profile
            currentUser={currentUser}
            onUserUpdate={handleUserUpdate}
            showToast={showToast}
          />
        );
      default:
        return <Dashboard providers={providers} movements={movements} />;
    }
  };

  return (
    <div className="app">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={() => { setNavOpen(false); handleLogout(); }}
        isOpen={navOpen}
        onClose={() => setNavOpen(false)}
      />
      
      <main>
        {!isOnline && <OfflineNotice />}
        
        {toast && (
          <div className="toast-container" role="status" aria-live="polite">
            <div className={`toast ${toast.type}`}>
              <span>{toast.message}</span>
            </div>
          </div>
        )}
        
        {installPrompt && !installDismissed && (
          <div className="install-banner noprint">
            <span className="install-banner-text">
              <Sparkles size={16} aria-hidden="true" style={{ verticalAlign: '-3px', marginRight: '6px' }} />
              Add 3PL Space to your home screen for quick standalone and offline access!
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className="btn primary" 
                style={{ padding: '6px 12px', fontSize: '12px' }} 
                onClick={triggerInstall}
              >
                Install App
              </button>
              <button 
                className="btn" 
                style={{ padding: '6px 12px', fontSize: '12px' }} 
                onClick={() => {
                  localStorage.setItem('tpl_space_install_dismissed', 'true');
                  setInstallDismissed(true);
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        
        <div className="topbar">
          <button
            className="menu-btn"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={navOpen}
          >
            <Menu size={22} />
          </button>
          <div className="topbar-titles">
            <h1>
              {activeTab === 'dash' && 'Dashboard'}
              {activeTab === 'move' && 'Inbound / Outbound'}
              {activeTab === 'prov' && '3PL Companies'}
              {activeTab === 'rep' && 'Reports'}
              {activeTab === 'profile' && 'Profile & Settings'}
            </h1>
            <div className="sub">
              {activeTab === 'dash' && 'Live space across your 3PL warehouses'}
              {activeTab === 'move' && 'Register pallet movements in and out'}
              {activeTab === 'prov' && 'Manage your 3PLs and contracted capacity'}
              {activeTab === 'rep' && 'Monthly and financial-year quarterly reports'}
              {activeTab === 'profile' && 'Manage your account email and password'}
            </div>
          </div>
          <div className="spacer"></div>
          {activeTab === 'dash' && (
            <span className="chip">
              <span className="dot"></span>
              <span>
                {providers.length > 0
                  ? `${movements.reduce((acc, m) => acc + (m.type === 'in' ? 1 : -1) * (m.pallets || 0), 0).toLocaleString()} pallets stored`
                  : '0 pallets stored'
                }
              </span>
            </span>
          )}
          <button
            className="topbar-logout"
            onClick={() => { setNavOpen(false); handleLogout(); }}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={20} />
          </button>
        </div>

        <div className="wrap">
          {loading && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>
              Loading warehouse records...
            </div>
          )}
          {!loading && renderActiveView()}
        </div>
      </main>
    </div>
  );
}
