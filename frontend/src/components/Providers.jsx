import React, { useState } from 'react';
import api from '../utils/api';
import { Building2, Save, X, Edit2, Trash2 } from 'lucide-react';

const MONTHS = [
  "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];

export default function Providers({ providers, movements, settings, onRefreshData, showToast }) {
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [pallets, setPallets] = useState('');
  const [cbm, setCbm] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      alert("Enter a company name.");
      return;
    }

    const payload = {
      name: name.trim(),
      contract_pallets: Math.round(Number(pallets) || 0),
      contract_cbm: Number(cbm) || 0
    };

    try {
      if (editId) {
        await api.put(`/api/providers/${editId}`, payload);
        if (showToast) showToast('Company details updated!', 'success');
      } else {
        await api.post('/api/providers', payload);
        if (showToast) showToast('New 3PL company registered!', 'success');
      }
      resetForm();
      onRefreshData();
    } catch (err) {
      console.error('Failed to save provider:', err);
      alert('Error: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEdit = (p) => {
    setEditId(p.id);
    setName(p.name);
    setPallets(p.contract_pallets || '');
    setCbm(p.contract_cbm || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to deactivate (soft-delete) this company? Historical movements will be kept, but the company will be hidden from dashboards and forms.")) {
      return;
    }
    try {
      await api.delete(`/api/providers/${id}`);
      if (showToast) showToast('3PL company deactivated.', 'info');
      onRefreshData();
    } catch (err) {
      console.error('Failed to delete provider:', err);
      alert('Delete failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const resetForm = () => {
    setEditId(null);
    setName('');
    setPallets('');
    setCbm('');
  };

  const handleFyChange = async (e) => {
    const newMonth = parseInt(e.target.value);
    try {
      await api.put('/api/settings', { fy_start_month: newMonth });
      onRefreshData();
    } catch (err) {
      console.error('Failed to update fiscal settings:', err);
      alert('Failed to save financial year start: ' + (err.response?.data?.error || err.message));
    }
  };

  // Helper: calculate inventory stored currently
  const getStoredForProvider = (providerId) => {
    let pals = 0;
    let cb = 0;

    movements.forEach(m => {
      if (m.provider_id !== providerId) return;
      const sign = m.type === 'in' ? 1 : -1;
      pals += sign * (Number(m.pallets) || 0);
      cb += sign * (Number(m.cbm) || 0);
    });

    return { pallets: pals, cbm: cb };
  };

  const fmt = (v) => (Number(v) || 0).toLocaleString();
  const fmtC = (v) => (Number(v) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="providers-view">
      {/* 1. Add / Edit Provider Form */}
      <div className="card">
        <div className="hd">
          <h2>{editId ? `Edit ${name}` : 'Add a 3PL company'}</h2>
          <p className="hint">Record each 3PL and the pallet / CBM capacity you have contracted with them.</p>
        </div>
        <div className="bd tight">
          <form onSubmit={handleSave}>
            <div className="grid g3">
              <div className="form-group">
                <label className="f">Company name</label>
                <input 
                  placeholder="e.g. Cool Logistics" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="f">Contracted pallet capacity</label>
                <input 
                  type="number" 
                  className="num" 
                  min="0" 
                  step="1" 
                  placeholder="0" 
                  value={pallets} 
                  onChange={(e) => setPallets(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="f">Contracted CBM capacity</label>
                <input 
                  type="number" 
                  className="num" 
                  min="0" 
                  step="0.01" 
                  placeholder="0.00" 
                  value={cbm} 
                  onChange={(e) => setCbm(e.target.value)}
                />
              </div>
            </div>

            <div className="row-actions">
              <button type="submit" className="btn primary">
                <Save size={16} />
                Save company
              </button>
              {editId && (
                <button type="button" className="btn" onClick={resetForm}>
                  <X size={16} />
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* 2. Providers List Table */}
      <div className="card">
        <div className="hd">
          <h2>Your 3PL companies</h2>
        </div>
        <div className="bd tight">
          <div className="tblwrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th className="r">Contract pallets</th>
                  <th className="r">Stored now</th>
                  <th className="r">Available</th>
                  <th className="r">Contract CBM</th>
                  <th className="r">Stored CBM</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {providers.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      <div className="empty">
                        <Building2 size={32} />
                        <div>No companies added yet. Register one above.</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  providers.map(p => {
                    const stored = getStoredForProvider(p.id);
                    const avail = (Number(p.contract_pallets) || 0) - stored.pallets;

                    return (
                      <tr key={p.id}>
                        <td><b>{p.name}</b></td>
                        <td className="r num">{fmt(p.contract_pallets)}</td>
                        <td className="r num">{fmt(stored.pallets)}</td>
                        <td 
                          className="r num" 
                          style={{ 
                            color: avail < 0 ? 'var(--danger)' : 'var(--ok)', 
                            fontWeight: '600' 
                          }}
                        >
                          {fmt(avail)}
                        </td>
                        <td className="r num">{fmtC(p.contract_cbm)}</td>
                        <td className="r num">{fmtC(stored.cbm)}</td>
                        <td className="r" style={{ whiteSpace: 'nowrap' }}>
                          <button className="mini" onClick={() => handleEdit(p)}>
                            <Edit2 size={12} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
                            Edit
                          </button>
                          {' '}
                          <button className="mini danger" onClick={() => handleDelete(p.id)}>
                            <Trash2 size={12} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 3. Financial Year Settings Card */}
      <div className="card">
        <div className="hd">
          <h2>Financial year</h2>
          <p className="hint">Used to build the quarterly reports. Set the month your financial year starts.</p>
        </div>
        <div className="bd tight">
          <div className="grid g3">
            <div className="form-group">
              <label className="f">Financial year starts in</label>
              <select 
                value={settings?.fy_start_month || 4} 
                onChange={handleFyChange}
              >
                {MONTHS.map((m, idx) => (
                  <option key={idx + 1} value={idx + 1}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
