import React from 'react';
import { Box, Layers, Archive, Building2 } from 'lucide-react';

export default function Dashboard({ providers, movements }) {
  // Helper to format values
  const fmt = (v) => (Number(v) || 0).toLocaleString();
  const fmtC = (v) => (Number(v) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Calculate stored inventory as of today (or total cumulative)
  const getStoredForProvider = (providerId) => {
    let pallets = 0;
    let cbm = 0;
    let boxes = 0;

    movements.forEach(m => {
      if (m.provider_id !== providerId) return;
      const sign = m.type === 'in' ? 1 : -1;
      pallets += sign * (Number(m.pallets) || 0);
      cbm += sign * (Number(m.cbm) || 0);
      boxes += sign * (Number(m.boxes) || 0);
    });

    return { pallets, cbm, boxes };
  };

  // Compute total aggregates
  let totalStoredPallets = 0;
  let totalStoredCbm = 0;
  let totalContractedPallets = 0;
  let totalContractedCbm = 0;

  providers.forEach(p => {
    const stored = getStoredForProvider(p.id);
    totalStoredPallets += stored.pallets;
    totalStoredCbm += stored.cbm;
    totalContractedPallets += Number(p.contract_pallets) || 0;
    totalContractedCbm += Number(p.contract_cbm) || 0;
  });

  const freePalletSpace = Math.max(0, totalContractedPallets - totalStoredPallets);

  return (
    <div className="dashboard-view">
      {/* 4 Overview Statistics Cards */}
      <div className="stats">
        <div className="stat in">
          <div className="lab">
            <Box size={16} />
            Pallets stored
          </div>
          <div className="val">
            {fmt(totalStoredPallets)}
            <small>/ {fmt(totalContractedPallets)}</small>
          </div>
        </div>

        <div className="stat">
          <div className="lab">
            <Layers size={16} />
            CBM stored
          </div>
          <div className="val">
            {fmtC(totalStoredCbm)}
            <small>/ {fmtC(totalContractedCbm)}</small>
          </div>
        </div>

        <div className="stat n">
          <div className="lab">
            <Archive size={16} />
            Pallet space free
          </div>
          <div className="val">
            {fmt(freePalletSpace)}
          </div>
        </div>

        <div className="stat out">
          <div className="lab">
            <Building2 size={16} />
            3PL Companies
          </div>
          <div className="val">
            {providers.length}
          </div>
        </div>
      </div>

      {/* Capacity Progress List */}
      <div className="card">
        <div className="hd">
          <h2>Capacity by 3PL</h2>
          <p className="hint">Stored today against your contracted pallet and CBM capacity.</p>
        </div>
        <div className="bd tight">
          {providers.length === 0 ? (
            <div className="empty">
              <Building2 size={32} />
              <div>No 3PL companies registered yet. Go to "3PL Companies" to add one.</div>
            </div>
          ) : (
            <div className="caps">
              {providers.map(p => {
                const stored = getStoredForProvider(p.id);
                const cp = Number(p.contract_pallets) || 0;
                const cc = Number(p.contract_cbm) || 0;

                const pctP = cp ? Math.min(100, (stored.pallets / cp) * 100) : 0;
                const pctC = cc ? Math.min(100, (stored.cbm / cc) * 100) : 0;

                const classP = stored.pallets > cp && cp ? 'over' : pctP > 85 ? 'warn' : '';
                const classC = stored.cbm > cc && cc ? 'over' : pctC > 85 ? 'warn' : '';

                return (
                  <div className="cap" key={p.id}>
                    <h4>{p.name}</h4>
                    <div className="meta">
                      Contracted {fmt(cp)} pallets · {fmtC(cc)} CBM
                    </div>

                    <div className="bar-lab">
                      <span>Pallets</span>
                      <b>
                        {fmt(stored.pallets)} / {fmt(cp)} · {fmt(Math.max(0, cp - stored.pallets))} free
                      </b>
                    </div>
                    <div className="bar">
                      <span className={classP} style={{ width: `${pctP}%` }}></span>
                    </div>

                    <div className="bar-lab">
                      <span>CBM</span>
                      <b>
                        {fmtC(stored.cbm)} / {fmtC(cc)} · {fmtC(Math.max(0, cc - stored.cbm))} free
                      </b>
                    </div>
                    <div className="bar">
                      <span className={classC} style={{ width: `${pctC}%` }}></span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
