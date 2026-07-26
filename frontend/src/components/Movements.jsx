import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Plus, Check, X, Search, FileDown, Box } from 'lucide-react';

export default function Movements({ providers, movements, onRefreshData, showToast }) {
  const [editId, setEditId] = useState(null);
  const [type, setType] = useState('in'); // 'in' or 'out'
  const [providerId, setProviderId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [batch, setBatch] = useState('');
  const [pallets, setPallets] = useState('');
  const [boxes, setBoxes] = useState('');
  const [cbm, setCbm] = useState('');
  const [note, setNote] = useState('');

  // Filtering states
  const [search, setSearch] = useState('');
  const [provFilter, setProvFilter] = useState('all');
  const [dirFilter, setDirFilter] = useState('all');

  // Set default provider when providers load
  useEffect(() => {
    if (providers.length > 0 && !providerId) {
      setProviderId(providers[0].id);
    }
  }, [providers, providerId]);

  // Form resets
  const resetForm = () => {
    setEditId(null);
    setType('in');
    setProviderId(providers[0]?.id || '');
    setDate(new Date().toISOString().slice(0, 10));
    setBatch('');
    setPallets('');
    setBoxes('');
    setCbm('');
    setNote('');
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!providerId) {
      alert("Please choose a 3PL company. If the list is empty, add a company first.");
      return;
    }
    if (!date) {
      alert("Date is required.");
      return;
    }

    const pCount = Math.round(Number(pallets) || 0);
    const bCount = Math.round(Number(boxes) || 0);
    const cVol = Number(cbm) || 0;

    if (pCount === 0 && bCount === 0 && cVol === 0) {
      alert("Enter at least a pallet count, box count or CBM.");
      return;
    }

    const payload = {
      provider_id: providerId,
      type,
      date,
      batch: batch.trim() || null,
      pallets: pCount,
      boxes: bCount,
      cbm: cVol,
      note: note.trim() || null
    };

    try {
      if (editId) {
        await api.put(`/api/movements/${editId}`, payload);
        if (showToast) showToast('Movement updated successfully!', 'success');
      } else {
        await api.post('/api/movements', payload);
        if (showToast) showToast('Movement added successfully!', 'success');
      }
      resetForm();
      onRefreshData(); // Trigger parent fetch to refresh stats and lists
    } catch (err) {
      console.error('Failed to save movement:', err);
      alert('Error: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEdit = (m) => {
    setEditId(m.id);
    setType(m.type);
    setProviderId(m.provider_id);
    setDate(m.date ? m.date.slice(0, 10) : '');
    setBatch(m.batch || '');
    setPallets(m.pallets || '');
    setBoxes(m.boxes || '');
    setCbm(m.cbm || '');
    setNote(m.note || '');

    // Scroll smoothly to top form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this movement record?")) return;

    try {
      await api.delete(`/api/movements/${id}`);
      if (showToast) showToast('Movement deleted successfully!', 'info');
      onRefreshData();
    } catch (err) {
      console.error('Failed to delete movement:', err);
      alert('Error: ' + (err.response?.data?.error || err.message));
    }
  };

  // Helper formatting functions
  const fmt = (v) => (Number(v) || 0).toLocaleString();
  const fmtC = (v) => (Number(v) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 });

  // Filtered movements log list
  const filteredMovements = movements.filter(m => {
    if (provFilter !== 'all' && String(m.provider_id) !== String(provFilter)) return false;
    if (dirFilter !== 'all' && m.type !== dirFilter) return false;
    
    if (search.trim()) {
      const q = search.toLowerCase();
      const batchStr = (m.batch || '').toLowerCase();
      const noteStr = (m.note || '').toLowerCase();
      const provNameStr = (m.provider_name || '').toLowerCase();
      if (!batchStr.includes(q) && !noteStr.includes(q) && !provNameStr.includes(q)) return false;
    }

    return true;
  });

  return (
    <div className="movements-view">
      {/* 1. Register a Movement Form */}
      <div className="card noprint">
        <div className="hd">
          <h2>{editId ? 'Edit movement record' : 'Register a movement'}</h2>
          <p className="hint">Record pallets going into or out of a 3PL, with batch, box count and CBM.</p>
        </div>
        <div className="bd tight">
          <form onSubmit={handleSave}>
            <div className="seg" style={{ marginBottom: '20px' }}>
              <button 
                type="button" 
                className={type === 'in' ? 'on-in' : ''} 
                onClick={() => setType('in')}
              >
                <FileDown size={16} />
                Inbound
              </button>
              <button 
                type="button" 
                className={type === 'out' ? 'on-out' : ''} 
                onClick={() => setType('out')}
              >
                <Plus size={16} style={{ transform: 'rotate(45deg)' }} />
                Outbound
              </button>
            </div>

            <div className="grid g3">
              <div className="form-group">
                <label className="f">3PL Company</label>
                <select 
                  value={providerId} 
                  onChange={(e) => setProviderId(e.target.value)}
                >
                  {providers.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="f">Date</label>
                <input 
                  type="date" 
                  value={date} 
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="f">Batch number</label>
                <input 
                  placeholder="e.g. B-24188" 
                  value={batch} 
                  onChange={(e) => setBatch(e.target.value)}
                />
              </div>
            </div>

            <div className="grid g3">
              <div className="form-group">
                <label className="f">Pallet count</label>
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
                <label className="f">Box count</label>
                <input 
                  type="number" 
                  className="num" 
                  min="0" 
                  step="1" 
                  placeholder="0" 
                  value={boxes} 
                  onChange={(e) => setBoxes(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="f">CBM</label>
                <input 
                  type="number" 
                  className="num" 
                  min="0" 
                  step="0.001" 
                  placeholder="0.000" 
                  value={cbm} 
                  onChange={(e) => setCbm(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="f">Note</label>
              <input 
                placeholder="optional comments" 
                value={note} 
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="row-actions">
              <button type="submit" className="btn primary">
                {editId ? 'Update movement' : 'Save movement'}
              </button>
              {editId && (
                <button type="button" className="btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* 2. Movement Log Table */}
      <div className="card">
        <div className="hd" style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <h2>Movement log</h2>
            <p className="hint">{movements.length} movements recorded</p>
          </div>
          <div className="spacer"></div>
          
          {/* Filtering row */}
          <div className="co-bar" style={{ margin: 0, padding: '8px 12px', background: 'transparent', border: 'none' }}>
            <select 
              value={provFilter} 
              onChange={(e) => setProvFilter(e.target.value)}
              style={{ maxWidth: '170px', padding: '6px 10px', fontSize: '13px' }}
            >
              <option value="all">All companies</option>
              {providers.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select 
              value={dirFilter} 
              onChange={(e) => setDirFilter(e.target.value)}
              style={{ maxWidth: '140px', padding: '6px 10px', fontSize: '13px' }}
            >
              <option value="all">All directions</option>
              <option value="in">Inbound</option>
              <option value="out">Outbound</option>
            </select>

            <div style={{ position: 'relative', display: 'inline-block' }}>
              <input 
                placeholder="Search batch / note / 3PL…" 
                value={search} 
                onChange={(e) => setSearch(e.target.value)}
                style={{ maxWidth: '200px', padding: '6px 10px 6px 30px', fontSize: '13px' }}
              />
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            </div>
          </div>
        </div>

        <div className="bd tight">
          <div className="tblwrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Dir</th>
                  <th>3PL</th>
                  <th>Batch</th>
                  <th className="r">Pallets</th>
                  <th className="r">Boxes</th>
                  <th className="r">CBM</th>
                  <th className="noprint"></th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan="8">
                      <div className="empty">
                        <Box size={32} />
                        <div>No movements match filters.</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map(m => {
                    const formattedDate = m.date ? m.date.slice(0, 10) : '—';
                    return (
                      <tr key={m.id}>
                        <td className="num">{formattedDate}</td>
                        <td>
                          <span className={`pill ${m.type}`}>
                            {m.type === 'in' ? 'IN' : 'OUT'}
                          </span>
                        </td>
                        <td>
                          <span className="pill co">{m.provider_name || '—'}</span>
                        </td>
                        <td>
                          {m.batch || '—'}
                          {m.note && (
                            <>
                              <br />
                              <span style={{ color: 'var(--muted)', fontSize: '11.5px' }}>{m.note}</span>
                            </>
                          )}
                        </td>
                        <td className="r num">{fmt(m.pallets)}</td>
                        <td className="r num">{fmt(m.boxes)}</td>
                        <td className="r num">{fmtC(m.cbm)}</td>
                        <td className="noprint r" style={{ whiteSpace: 'nowrap' }}>
                          <button className="mini" onClick={() => handleEdit(m)} aria-label="Edit this movement">Edit</button>
                          {' '}
                          <button className="mini danger" onClick={() => handleDelete(m.id)} aria-label="Delete this movement">Del</button>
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
    </div>
  );
}
