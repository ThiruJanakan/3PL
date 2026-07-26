import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Building2,
  BarChart3,
  LogOut,
  Package,
  UserCog,
  X
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onLogout, isOpen, onClose }) {
  // Navigate then close the drawer (no-op on desktop where onClose isn't needed)
  const go = (tab) => {
    setActiveTab(tab);
    if (onClose) onClose();
  };

  return (
    <>
      {isOpen && <div className="nav-backdrop" onClick={onClose} />}

      <aside className={isOpen ? 'open' : ''}>
        <div className="brand">
          <div className="mark">
            <Package size={22} color="#fff" />
          </div>
          <div>
            <b>3PL Space</b>
            <span>Warehouse management</span>
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav>
          <div className="lbl">Workspace</div>
          <button
            className={activeTab === 'dash' ? 'active' : ''}
            onClick={() => go('dash')}
          >
            <LayoutDashboard />
            Dashboard
          </button>
          <button
            className={activeTab === 'move' ? 'active' : ''}
            onClick={() => go('move')}
          >
            <ArrowLeftRight />
            Inbound / Outbound
          </button>
          <button
            className={activeTab === 'prov' ? 'active' : ''}
            onClick={() => go('prov')}
          >
            <Building2 />
            3PL Companies
          </button>
          <button
            className={activeTab === 'rep' ? 'active' : ''}
            onClick={() => go('rep')}
          >
            <BarChart3 />
            Reports
          </button>

          <div className="lbl">Account</div>
          <button
            className={activeTab === 'profile' ? 'active' : ''}
            onClick={() => go('profile')}
          >
            <UserCog />
            Profile & Settings
          </button>
        </nav>

        <div className="foot">
          <button onClick={onLogout} style={{ border: '1px solid #ef4444', color: '#f87171', width: '100%' }}>
            <LogOut />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
