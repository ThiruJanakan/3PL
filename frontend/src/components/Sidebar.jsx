import React from 'react';
import { 
  LayoutDashboard,
  ArrowLeftRight,
  Building2,
  BarChart3,
  LogOut,
  Package,
  UserCog
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onLogout }) {
  return (
    <aside>
      <div className="brand">
        <div className="mark">
          <Package size={22} color="#fff" />
        </div>
        <div>
          <b>3PL Space</b>
          <span>Warehouse management</span>
        </div>
      </div>

      <nav>
        <div className="lbl">Workspace</div>
        <button 
          className={activeTab === 'dash' ? 'active' : ''} 
          onClick={() => setActiveTab('dash')}
        >
          <LayoutDashboard />
          Dashboard
        </button>
        <button 
          className={activeTab === 'move' ? 'active' : ''} 
          onClick={() => setActiveTab('move')}
        >
          <ArrowLeftRight />
          Inbound / Outbound
        </button>
        <button 
          className={activeTab === 'prov' ? 'active' : ''} 
          onClick={() => setActiveTab('prov')}
        >
          <Building2 />
          3PL Companies
        </button>
        <button
          className={activeTab === 'rep' ? 'active' : ''}
          onClick={() => setActiveTab('rep')}
        >
          <BarChart3 />
          Reports
        </button>

        <div className="lbl">Account</div>
        <button
          className={activeTab === 'profile' ? 'active' : ''}
          onClick={() => setActiveTab('profile')}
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
  );
}
