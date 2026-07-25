import React, { useState, useEffect } from 'react';
import ExcelJS from 'exceljs';
import { BarChart3, FileSpreadsheet, Calendar, CalendarRange, Box } from 'lucide-react';

const MONTHS = [
  "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];

export default function Reports({ providers, movements, settings }) {
  const [repType, setRepType] = useState('month'); // 'month' or 'quarter'
  const [repMonth, setRepMonth] = useState('');
  const [repFyYear, setRepFyYear] = useState('');
  const [repQuarter, setRepQuarter] = useState('1'); // '1', '2', '3', '4', 'full'

  // Initialize dates
  useEffect(() => {
    const todayDate = new Date();
    if (!repMonth) {
      setRepMonth(`${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}`);
    }
    if (!repFyYear && settings) {
      const fyStart = settings.fy_start_month || 4;
      const curMonth = todayDate.getMonth() + 1;
      setRepFyYear(curMonth >= fyStart ? todayDate.getFullYear() : todayDate.getFullYear() - 1);
    }
  }, [settings, repMonth, repFyYear]);

  // Formatting helpers
  const fmt = (v) => (Number(v) || 0).toLocaleString();
  const fmtC = (v) => (Number(v) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtNum = (v) => Number.isInteger(v) ? fmt(v) : fmtC(v);

  // Math helpers
  const n0 = (v) => Math.round(Number(v) || 0);
  const n3 = (v) => Number(v) || 0;

  // Date and Range calculations matching original
  const getMonthRange = (ym) => {
    if (!ym) return { start: '', end: '', months: [] };
    const [y, m] = ym.split("-").map(Number);
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return {
      start: `${y}-${String(m).padStart(2, "0")}-01`,
      end: `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
      months: [{ y, m }]
    };
  };

  const getQuarterMonths = (fyStart, fyYear, q) => {
    const list = [];
    const base = q === 'full' ? 0 : (Number(q) - 1) * 3;
    const count = q === 'full' ? 12 : 3;

    for (let i = 0; i < count; i++) {
      const mi = (fyStart - 1) + base + i;
      const y = fyYear + Math.floor(mi / 12);
      const m = (mi % 12) + 1;
      list.push({ y, m });
    }
    return list;
  };

  const getRangeFromMonths = (ms) => {
    if (ms.length === 0) return { start: '', end: '', months: [] };
    const a = ms[0];
    const b = ms[ms.length - 1];
    const lastDay = new Date(Date.UTC(b.y, b.m, 0)).getUTCDate();
    return {
      start: `${a.y}-${String(a.m).padStart(2, "0")}-01`,
      end: `${b.y}-${String(b.m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
      months: ms
    };
  };

  const getPeriod = () => {
    if (repType === 'month') {
      if (!repMonth) return null;
      const r = getMonthRange(repMonth);
      r.label = MONTHS[r.months[0].m - 1] + " " + r.months[0].y;
      r.kind = "month";
      return r;
    }

    const fyStart = settings?.fy_start_month || 4;
    const fyYearVal = parseInt(repFyYear);
    if (!fyYearVal) return null;

    const ms = getQuarterMonths(fyStart, fyYearVal, repQuarter);
    const r = getRangeFromMonths(ms);
    const fyEnd = fyStart === 1 ? fyYearVal : fyYearVal + 1;
    const fyLabel = fyStart === 1 ? `FY ${fyYearVal}` : `FY ${fyYearVal}/${String(fyEnd).slice(2)}`;
    
    r.label = (repQuarter === 'full' ? "Full year — " : `Q${repQuarter} — `) + fyLabel;
    r.kind = "quarter";
    r.q = repQuarter;
    r.fyLabel = fyLabel;
    return r;
  };

  const getStoredAsOf = (providerId, dateLimit) => {
    let pals = 0;
    let cb = 0;

    movements.forEach(m => {
      if (m.provider_id !== providerId) return;
      if (dateLimit && m.date > dateLimit) return;
      const sign = m.type === 'in' ? 1 : -1;
      pals += sign * n0(m.pallets);
      cb += sign * n3(m.cbm);
    });

    return { pallets: pals, cbm: cb };
  };

  const getPeriodData = (r) => {
    if (!r) return null;

    const inMovements = movements.filter(m => m.type === 'in' && m.date >= r.start && m.date <= r.end);
    const outMovements = movements.filter(m => m.type === 'out' && m.date >= r.start && m.date <= r.end);

    const sumMovements = (arr) => arr.reduce((acc, m) => ({
      pallets: acc.pallets + n0(m.pallets),
      boxes: acc.boxes + n0(m.boxes),
      cbm: acc.cbm + n3(m.cbm)
    }), { pallets: 0, boxes: 0, cbm: 0 });

    const inbound = sumMovements(inMovements);
    const outbound = sumMovements(outMovements);

    const periodMoves = movements
      .filter(m => m.date >= r.start && m.date <= r.end)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    const avail = providers.map(p => {
      const stored = getStoredAsOf(p.id, r.end);
      const cP = n0(p.contract_pallets);
      const cC = n3(p.contract_cbm);
      return {
        id: p.id,
        name: p.name,
        cP,
        sP: stored.pallets,
        aP: cP - stored.pallets,
        cC,
        sC: stored.cbm,
        aC: cC - stored.cbm
      };
    });

    return { inbound, outbound, moves: periodMoves, avail };
  };

  // Render & Math Contexts
  const r = getPeriod();
  const d = getPeriodData(r);

  // Border helper
  const allBorder = (color = "FFE2E8F0") => {
    const b = { style: "thin", color: { argb: color } };
    return { top: b, left: b, bottom: b, right: b };
  };

  // Sheet Header styling helper
  const styleSheetHeader = (row, columnsCount, bgColor = "FF1E293B") => {
    row.height = 26;
    for (let i = 1; i <= columnsCount; i++) {
      const cell = row.getCell(i);
      cell.font = { name: "Segoe UI", bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgColor } };
      cell.alignment = { vertical: "middle", horizontal: i === 1 ? "left" : "right", wrapText: true };
      cell.border = allBorder("FF0F172A");
    }
  };

  const handleExport = async () => {
    if (!r || !d) {
      alert("Please choose a valid report period first.");
      return;
    }

    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = "3PL Space Management";
      wb.created = new Date();

      /* 1. Summary Sheet */
      const ss = wb.addWorksheet("Summary", { views: [{ showGridLines: true }] });
      ss.columns = [
        { width: 34 }, // Company name / Activity field
        { width: 18 }, // Pallets
        { width: 18 }, // Boxes
        { width: 18 }, // CBM
        { width: 18 }, // Contract CBM
        { width: 18 }  // Available CBM
      ];
      
      // Title Block: Merged Row 1
      ss.getRow(1).height = 38;
      ss.mergeCells("A1:F1");
      const titleCell = ss.getCell("A1");
      titleCell.value = " 📊 3PL WAREHOUSE STORAGE REPORT";
      titleCell.font = { name: "Segoe UI", bold: true, size: 13, color: { argb: "FFFFFFFF" } };
      titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } }; // Slate-900
      titleCell.alignment = { vertical: "middle", horizontal: "left" };
      
      // Subtitle Block: Merged Row 2
      ss.getRow(2).height = 24;
      ss.mergeCells("A2:F2");
      const subtitleCell = ss.getCell("A2");
      subtitleCell.value = ` Report Period: ${r.label}  (${r.start} to ${r.end})`;
      subtitleCell.font = { name: "Segoe UI", size: 10, color: { argb: "FF94A3B8" } }; // Slate-400
      subtitleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } }; // Slate-800
      subtitleCell.alignment = { vertical: "middle", horizontal: "left" };

      // Spacers
      ss.addRow([]);
      ss.addRow([]);

      // Section 1: Movement Summary Title
      ss.addRow(["INBOUND & OUTBOUND MOVEMENT SUMMARY"]).font = { name: "Segoe UI", bold: true, size: 11, color: { argb: "FF0891B2" } };
      
      const hr = ss.addRow(["Activity Type", "Pallets", "Boxes", "CBM Volume", "", ""]);
      styleSheetHeader(hr, 4, "FF0891B2"); // Cyan header for movements
      hr.getCell(1).alignment = { vertical: "middle", horizontal: "left" };

      const rIn = ss.addRow(["Total Inbound Receipts", d.inbound.pallets, d.inbound.boxes, +d.inbound.cbm.toFixed(3)]);
      const rOut = ss.addRow(["Total Outbound Shipments", d.outbound.pallets, d.outbound.boxes, +d.outbound.cbm.toFixed(3)]);

      [rIn, rOut].forEach((row, idx) => {
        row.height = 22;
        row.eachCell((c, cn) => {
          if (cn <= 4) {
            c.border = allBorder();
            c.font = { name: "Segoe UI", size: 10 };
            if (idx % 2 === 1) {
              c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
            }
            if (cn > 1) {
              c.numFmt = cn === 4 ? "#,##0.000" : "#,##0";
              c.alignment = { vertical: "middle", horizontal: "right" };
            } else {
              c.font = { name: "Segoe UI", bold: true, color: { argb: idx === 0 ? "FF0E7490" : "FF7C3AED" } };
              c.alignment = { vertical: "middle", horizontal: "left" };
            }
          }
        });
      });

      // Net Delta Row
      const rNet = ss.addRow(["Net Storage Delta (In - Out)", d.inbound.pallets - d.outbound.pallets, d.inbound.boxes - d.outbound.boxes, +(d.inbound.cbm - d.outbound.cbm).toFixed(3)]);
      rNet.height = 24;
      rNet.eachCell((c, cn) => {
        if (cn <= 4) {
          c.font = { name: "Segoe UI", bold: true, size: 10 };
          c.border = {
            top: { style: "thin", color: { argb: "FFCBD5E1" } },
            bottom: { style: "double", color: { argb: "FF0F172A" } } // Accounting double outline
          };
          c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } }; // Soft gray totals highlight
          if (cn > 1) {
            c.numFmt = cn === 4 ? "#,##0.000" : "#,##0";
            c.alignment = { vertical: "middle", horizontal: "right" };
          } else {
            c.alignment = { vertical: "middle", horizontal: "left" };
          }
        }
      });

      // Spacers
      ss.addRow([]);
      ss.addRow([]);

      // Section 2: Availability Table Title
      ss.addRow(["3PL COMPANY MONTH-END CAPACITY STATUS"]).font = { name: "Segoe UI", bold: true, size: 11, color: { argb: "FF0F172A" } };

      const ah = ss.addRow(["3PL Company", "Contract Pallets", "Stored Pallets", "Available Pallets", "Contract CBM", "Available CBM"]);
      styleSheetHeader(ah, 6, "FF1E293B"); // Dark Slate header for capacities
      ah.getCell(1).alignment = { vertical: "middle", horizontal: "left" };

      const availStart = ss.rowCount + 1;
      d.avail.forEach((a, idx) => {
        const row = ss.addRow([a.name, a.cP, a.sP, a.aP, +a.cC.toFixed(2), +a.aC.toFixed(2)]);
        row.height = 22;
        row.eachCell((c, cn) => {
          c.border = allBorder();
          c.font = { name: "Segoe UI", size: 10 };
          if (idx % 2 === 1) {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
          }
          if (cn > 1) {
            c.numFmt = cn >= 5 ? "#,##0.00" : "#,##0";
            c.alignment = { vertical: "middle", horizontal: "right" };
          } else {
            c.font = { name: "Segoe UI", bold: true };
            c.alignment = { vertical: "middle", horizontal: "left" };
          }
        });
        
        // Color code available columns based on status (negative red, positive green)
        const cellAp = row.getCell(4);
        cellAp.font = { name: "Segoe UI", bold: true, color: { argb: a.aP < 0 ? "FFDC2626" : "FF16A34A" } };
        
        const cellAc = row.getCell(6);
        cellAc.font = { name: "Segoe UI", bold: true, color: { argb: a.aC < 0 ? "FFDC2626" : "FF16A34A" } };
      });
      const availEnd = ss.rowCount;

      // Add soft data-bars to contract columns if data exists
      if (availEnd >= availStart) {
        ss.addConditionalFormatting({
          ref: `C${availStart}:C${availEnd}`,
          rules: [{ type: "dataBar", cfvo: [{ type: "min" }, { type: "max" }], gradient: false, color: { argb: "FFE2E8F0" } }]
        });
      }

      /* 2. Movements Sheet */
      const ms = wb.addWorksheet("Movements Log", { views: [{ state: "frozen", ySplit: 1, showGridLines: true }] });
      ms.columns = [
        { header: "Date", key: "date", width: 15 },
        { header: "Direction", key: "dir", width: 14 },
        { header: "3PL Company", key: "prov", width: 26 },
        { header: "Batch Reference", key: "batch", width: 18 },
        { header: "Pallets", key: "pallets", width: 13 },
        { header: "Boxes", key: "boxes", width: 13 },
        { header: "CBM Volume", key: "cbm", width: 14 },
        { header: "Movement Note", key: "note", width: 32 }
      ];

      const msHeader = ms.getRow(1);
      styleSheetHeader(msHeader, 8, "FF1E293B");
      msHeader.getCell(1).alignment = { vertical: "middle", horizontal: "left" };
      msHeader.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
      msHeader.getCell(3).alignment = { vertical: "middle", horizontal: "left" };
      msHeader.getCell(4).alignment = { vertical: "middle", horizontal: "left" };
      msHeader.getCell(8).alignment = { vertical: "middle", horizontal: "left" };

      d.moves.forEach((m, idx) => {
        const row = ms.addRow({
          date: m.date ? m.date.slice(0, 10) : '',
          dir: m.type === "in" ? "Inbound" : "Outbound",
          prov: m.provider_name || "—",
          batch: m.batch || "",
          pallets: n0(m.pallets),
          boxes: n0(m.boxes),
          cbm: +n3(m.cbm).toFixed(3),
          note: m.note || ""
        });
        row.height = 20;

        row.eachCell((c, cn) => {
          c.border = allBorder();
          c.font = { name: "Segoe UI", size: 10 };
          if (idx % 2 === 1) {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
          }
          if (cn === 1) {
            c.alignment = { vertical: "middle", horizontal: "left" };
          } else if (cn === 2) {
            c.alignment = { vertical: "middle", horizontal: "center" };
            c.font = { name: "Segoe UI", bold: true, color: { argb: m.type === "in" ? "FF0E7490" : "FF7C3AED" } };
          } else if (cn === 3 || cn === 4 || cn === 8) {
            c.alignment = { vertical: "middle", horizontal: "left" };
          } else if (cn >= 5 && cn <= 7) {
            c.numFmt = cn === 7 ? "#,##0.000" : "#,##0";
            c.alignment = { vertical: "middle", horizontal: "right" };
          }
        });
      });

      const dataEnd = ms.rowCount;
      if (dataEnd > 1) {
        // Add net totals row
        const tot = ms.addRow({
          date: "", dir: "", prov: "", batch: "NET STORAGE DELTA",
          pallets: d.inbound.pallets - d.outbound.pallets,
          boxes: d.inbound.boxes - d.outbound.boxes,
          cbm: +(d.inbound.cbm - d.outbound.cbm).toFixed(3),
          note: "Net level change in report period"
        });
        tot.height = 24;

        tot.eachCell((c, cn) => {
          c.font = { name: "Segoe UI", bold: true, size: 10 };
          c.border = {
            top: { style: "thin", color: { argb: "FFCBD5E1" } },
            bottom: { style: "double", color: { argb: "FF0F172A" } }
          };
          c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
          if (cn >= 5 && cn <= 7) {
            c.numFmt = cn === 7 ? "#,##0.000" : "#,##0";
            c.alignment = { vertical: "middle", horizontal: "right" };
          } else if (cn === 4 || cn === 8) {
            c.alignment = { vertical: "middle", horizontal: "left" };
          }
        });
      }
      ms.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 8 } };

      /* 3. By-Month Breakdown (For Quarterly reports) */
      if (r.kind === "quarter") {
        const bs = wb.addWorksheet("By Month", { views: [{ state: "frozen", ySplit: 1, showGridLines: true }] });
        bs.columns = [
          { header: "Month Period", key: "m", width: 18 },
          { header: "Inbound Pallets", key: "ip", width: 15 },
          { header: "Inbound Boxes", key: "ib", width: 15 },
          { header: "Inbound CBM", key: "ic", width: 15 },
          { header: "Outbound Pallets", key: "op", width: 15 },
          { header: "Outbound Boxes", key: "ob", width: 15 },
          { header: "Outbound CBM", key: "oc", width: 15 }
        ];

        const bsHeader = bs.getRow(1);
        styleSheetHeader(bsHeader, 7, "FF1E293B");
        bsHeader.getCell(1).alignment = { vertical: "middle", horizontal: "left" };

        r.months.forEach((mm, idx) => {
          const subRange = getMonthRange(`${mm.y}-${String(mm.m).padStart(2, "0")}`);
          const pd = getPeriodData(subRange);

          const row = bs.addRow({
            m: MONTHS[mm.m - 1] + " " + mm.y,
            ip: pd.inbound.pallets,
            ib: pd.inbound.boxes,
            ic: +pd.inbound.cbm.toFixed(3),
            op: pd.outbound.pallets,
            ob: pd.outbound.boxes,
            oc: +pd.outbound.cbm.toFixed(3)
          });
          row.height = 20;

          row.eachCell((c, cn) => {
            c.border = allBorder();
            c.font = { name: "Segoe UI", size: 10 };
            if (idx % 2 === 1) {
              c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
            }
            if (cn > 1) {
              c.numFmt = (cn === 4 || cn === 7) ? "#,##0.000" : "#,##0";
              c.alignment = { vertical: "middle", horizontal: "right" };
            } else {
              c.font = { name: "Segoe UI", bold: true };
              c.alignment = { vertical: "middle", horizontal: "left" };
            }
          });
        });

        // Add Totals for months breakdown
        const tot = bs.addRow({
          m: "GRAND TOTAL",
          ip: d.inbound.pallets,
          ib: d.inbound.boxes,
          ic: +d.inbound.cbm.toFixed(3),
          op: d.outbound.pallets,
          ob: d.outbound.boxes,
          oc: +d.outbound.cbm.toFixed(3)
        });
        tot.height = 24;
        tot.eachCell((c, cn) => {
          c.font = { name: "Segoe UI", bold: true, size: 10 };
          c.border = {
            top: { style: "thin", color: { argb: "FFCBD5E1" } },
            bottom: { style: "double", color: { argb: "FF0F172A" } }
          };
          c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
          if (cn > 1) {
            c.numFmt = (cn === 4 || cn === 7) ? "#,##0.000" : "#,##0";
            c.alignment = { vertical: "middle", horizontal: "right" };
          } else {
            c.alignment = { vertical: "middle", horizontal: "left" };
          }
        });

        bs.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 7 } };
      }

      // Write workbook to buffer and trigger download
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      
      const filename = `3PL_Space_${r.kind === "quarter" ? (r.q === "full" ? "FullYear" : "Q" + r.q) + "_" + r.fyLabel.replace(/[ /]/g, "") : r.months[0].y + "-" + String(r.months[0].m).padStart(2, "0")}.xlsx`;
      
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export Excel:", err);
      alert("Failed to export: " + err.message);
    }
  };

  // Preview helper values
  const maxV = d ? Math.max(1, d.inbound.pallets, d.outbound.pallets, d.inbound.boxes, d.outbound.boxes, d.inbound.cbm, d.outbound.cbm) : 1;
  const renderBar = (v, c) => (
    <div 
      className={`cbar ${c}`} 
      style={{ height: `${Math.max(4, (v / maxV) * 130)}px` }}
    >
      <span>{fmtNum(v)}</span>
    </div>
  );

  return (
    <div className="reports-view">
      {/* 1. Generate Report Settings Card */}
      <div className="card noprint">
        <div className="hd">
          <h2>Generate report</h2>
          <p className="hint">Preview on screen, then export a formatted, filterable Excel workbook with in-sheet data bar visualizations.</p>
        </div>
        <div className="bd tight">
          <div className="seg" style={{ marginBottom: '16px' }}>
            <button 
              className={repType === 'month' ? 'on-in' : ''} 
              onClick={() => setRepType('month')}
            >
              <Calendar size={16} />
              Monthly
            </button>
            <button 
              className={repType === 'quarter' ? 'on-in' : ''} 
              onClick={() => setRepType('quarter')}
            >
              <CalendarRange size={16} />
              Quarterly (FY)
            </button>
          </div>

          {repType === 'month' ? (
            <div className="grid g3">
              <div className="form-group">
                <label className="f">Report month</label>
                <input 
                  type="month" 
                  value={repMonth} 
                  onChange={(e) => setRepMonth(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="grid g3">
              <div className="form-group">
                <label className="f">Financial year starting</label>
                <input 
                  type="number" 
                  className="num" 
                  min="2000" 
                  max="2100" 
                  step="1" 
                  value={repFyYear}
                  onChange={(e) => setRepFyYear(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="f">Period</label>
                <select 
                  value={repQuarter} 
                  onChange={(e) => setRepQuarter(e.target.value)}
                >
                  <option value="1">Q1</option>
                  <option value="2">Q2</option>
                  <option value="3">Q3</option>
                  <option value="4">Q4</option>
                  <option value="full">Full year</option>
                </select>
              </div>
            </div>
          )}

          <div className="row-actions">
            <button className="btn green" onClick={handleExport}>
              <FileSpreadsheet size={18} />
              Export to Excel
            </button>
          </div>
        </div>
      </div>

      {/* 2. Report Output Preview */}
      {r && d && (
        <div className="report-preview">
          {/* Stats Section */}
          <div className="stats">
            <div className="stat in">
              <div className="lab">Inbound pallets</div>
              <div className="val">{fmt(d.inbound.pallets)}</div>
            </div>
            <div className="stat in">
              <div className="lab">Inbound boxes</div>
              <div className="val">{fmt(d.inbound.boxes)}</div>
            </div>
            <div className="stat in">
              <div className="lab">Inbound CBM</div>
              <div className="val">{fmtC(d.inbound.cbm)}</div>
            </div>
            <div className="stat out">
              <div className="lab">Outbound pallets</div>
              <div className="val">{fmt(d.outbound.pallets)}</div>
            </div>
          </div>
          
          <div className="stats" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="stat out">
              <div className="lab">Outbound boxes</div>
              <div className="val">{fmt(d.outbound.boxes)}</div>
            </div>
            <div className="stat out">
              <div className="lab">Outbound CBM</div>
              <div className="val">{fmtC(d.outbound.cbm)}</div>
            </div>
            <div className="stat n">
              <div className="lab">Net pallets (in − out)</div>
              <div className="val">{fmt(d.inbound.pallets - d.outbound.pallets)}</div>
            </div>
          </div>

          {/* Visualization Section */}
          <div className="card">
            <div className="hd" style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
              <h2>{r.label}</h2>
              <div className="spacer"></div>
              <div className="noprint">
                <button className="btn green" onClick={handleExport}>
                  <FileSpreadsheet size={16} />
                  Export to Excel
                </button>
              </div>
            </div>
            <div className="bd">
              <div className="chartbox">
                <div className="cgrp">
                  <div className="cbars">
                    {renderBar(d.inbound.pallets, 'i')}
                    {renderBar(d.outbound.pallets, 'o')}
                  </div>
                  <div className="clabel">Pallets</div>
                </div>
                
                <div className="cgrp">
                  <div className="cbars">
                    {renderBar(d.inbound.boxes, 'i')}
                    {renderBar(d.outbound.boxes, 'o')}
                  </div>
                  <div className="clabel">Boxes</div>
                </div>

                <div className="cgrp">
                  <div className="cbars">
                    {renderBar(d.inbound.cbm, 'i')}
                    {renderBar(d.outbound.cbm, 'o')}
                  </div>
                  <div className="clabel">CBM</div>
                </div>
              </div>
              <div className="legend">
                <span><i style={{ background: 'var(--in)' }}></i>Inbound</span>
                <span><i style={{ background: 'var(--out)' }}></i>Outbound</span>
              </div>
            </div>
          </div>

          {/* Month-end availability table */}
          <div className="card">
            <div className="hd">
              <h2>Month-end availability by 3PL</h2>
              <p className="hint">Contracted vs stored as at {r.end}.</p>
            </div>
            <div className="bd tight">
              <div className="tblwrap">
                <table>
                  <thead>
                    <tr>
                      <th>3PL company</th>
                      <th className="r">Contract pal.</th>
                      <th className="r">Stored pal.</th>
                      <th className="r">Available pal.</th>
                      <th className="r">Contract CBM</th>
                      <th className="r">Stored CBM</th>
                      <th className="r">Available CBM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.avail.length === 0 ? (
                      <tr>
                        <td colSpan="7">
                          <div className="empty" style={{ padding: '22px' }}>No companies registered.</div>
                        </td>
                      </tr>
                    ) : (
                      d.avail.map(a => (
                        <tr key={a.id}>
                          <td><b>{a.name}</b></td>
                          <td className="r num">{fmt(a.cP)}</td>
                          <td className="r num">{fmt(a.sP)}</td>
                          <td className="r num" style={{ color: a.aP < 0 ? 'var(--danger)' : 'var(--ok)', fontWeight: '600' }}>{fmt(a.aP)}</td>
                          <td className="r num">{fmtC(a.cC)}</td>
                          <td className="r num">{fmtC(a.sC)}</td>
                          <td className="r num" style={{ color: a.aC < 0 ? 'var(--danger)' : 'var(--ok)', fontWeight: '600' }}>{fmtC(a.aC)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Movements list in period */}
          <div className="card">
            <div className="hd">
              <h2>Movements in period</h2>
              <p className="hint">{d.moves.length} movement(s).</p>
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
                    </tr>
                  </thead>
                  <tbody>
                    {d.moves.length === 0 ? (
                      <tr>
                        <td colSpan="7">
                          <div className="empty" style={{ padding: '22px' }}>No movements in this period.</div>
                        </td>
                      </tr>
                    ) : (
                      d.moves.map(m => (
                        <tr key={m.id}>
                          <td className="num">{m.date ? m.date.slice(0, 10) : '—'}</td>
                          <td>
                            <span className={`pill ${m.type}`}>{m.type === 'in' ? 'IN' : 'OUT'}</span>
                          </td>
                          <td>
                            <span className="pill co">{m.provider_name}</span>
                          </td>
                          <td>{m.batch || '—'}</td>
                          <td className="r num">{fmt(m.pallets)}</td>
                          <td className="r num">{fmt(m.boxes)}</td>
                          <td className="r num">{fmtC(m.cbm)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {d.moves.length > 0 && (
                    <tfoot>
                      <tr className="grand">
                        <td colSpan="4">Inbound total</td>
                        <td className="r">{fmt(d.inbound.pallets)}</td>
                        <td className="r">{fmt(d.inbound.boxes)}</td>
                        <td className="r">{fmtC(d.inbound.cbm)}</td>
                      </tr>
                      <tr className="grand">
                        <td colSpan="4">Outbound total</td>
                        <td className="r">{fmt(d.outbound.pallets)}</td>
                        <td className="r">{fmt(d.outbound.boxes)}</td>
                        <td className="r">{fmtC(d.outbound.cbm)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
