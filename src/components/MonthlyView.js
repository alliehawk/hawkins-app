import React, { useState } from 'react';
import { MONTHS, MONTHLY_SAVINGS } from '../data/funds';

const fmt = (n) => '$' + Math.round(n).toLocaleString();

export default function MonthlyView({ funds, loans, actuals, loanActuals, onUpdateActual, onUpdateLoanActual, onUpdatePlan, totalAllocatedPerMonth }) {
  const [activeMonth, setActiveMonth] = useState(MONTHS[0].id);

  const month = MONTHS.find(m => m.id === activeMonth);
  const allFundsForMonth = funds.filter(f => (f.plan[activeMonth] || 0) > 0);
  const loanPlanned = loans.plan[activeMonth] || 0;
  const totalPlanned = (totalAllocatedPerMonth[activeMonth] || 0);
  const remaining = MONTHLY_SAVINGS - totalPlanned;

  return (
    <div>
      <h1 className="section-heading">Monthly Plan</h1>
      <p className="section-sub">Track planned vs actual contributions each month. Yellow cells = enter what you actually put in.</p>

      {/* Month selector */}
      <div className="flex gap-8 mb-20" style={{ flexWrap: 'wrap' }}>
        {MONTHS.map(m => (
          <button
            key={m.id}
            className={`btn ${activeMonth === m.id ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveMonth(m.id)}
          >
            {m.short}
          </button>
        ))}
      </div>

      {/* Month summary */}
      <div className="stat-grid mb-20">
        <div className="stat-card">
          <div className="stat-label">Month</div>
          <div className="stat-value" style={{ fontSize: 20 }}>{month.label}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total planned</div>
          <div className="stat-value">{fmt(totalPlanned)}</div>
          <div className="stat-sub">of {fmt(MONTHLY_SAVINGS)} available</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Unallocated</div>
          <div className="stat-value" style={{ color: remaining < 0 ? 'var(--red)' : remaining > 0 ? 'var(--sage)' : 'var(--navy)' }}>
            {fmt(remaining)}
          </div>
          <div className="stat-sub">{remaining < 0 ? 'Over budget!' : remaining > 0 ? 'Available to allocate' : 'Fully allocated'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active funds</div>
          <div className="stat-value">{allFundsForMonth.length + (loanPlanned > 0 ? 1 : 0)}</div>
          <div className="stat-sub">receiving contributions</div>
        </div>
      </div>

      {remaining < 0 && (
        <div className="alert alert-red mb-16">
          ⚠️ This month is over-allocated by {fmt(Math.abs(remaining))}. Review the planned amounts below and reduce one or more to stay within {fmt(MONTHLY_SAVINGS)}.
        </div>
      )}

      {allFundsForMonth.length === 0 && loanPlanned === 0 && (
        <div className="alert alert-navy mb-16">
          No planned contributions for {month.label}. Use the fund detail view or the dashboard to add contributions for this month.
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div className="card-title">{month.label} allocations</div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fund</th>
                <th style={{ textAlign: 'right' }}>Planned</th>
                <th style={{ textAlign: 'right' }}>Actual</th>
                <th style={{ textAlign: 'right' }}>Variance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {allFundsForMonth.map(fund => {
                const planned = fund.plan[activeMonth] || 0;
                const actualKey = `${fund.id}_${activeMonth}`;
                const actual = actuals[actualKey] !== undefined ? actuals[actualKey] : null;
                const variance = actual !== null ? actual - planned : null;

                return (
                  <tr key={fund.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{fund.emoji}</span>
                        <span style={{ fontWeight: 500 }}>{fund.name}</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>{fund.deadline}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 500 }}>{fmt(planned)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <input
                        className="input"
                        style={{ width: 90, padding: '4px 8px', fontSize: 13, background: 'var(--amber-light)', textAlign: 'right' }}
                        type="number"
                        placeholder="—"
                        value={actual !== null ? actual : ''}
                        onChange={e => onUpdateActual(fund.id, activeMonth, parseFloat(e.target.value) || 0)}
                      />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {variance !== null ? (
                        <span style={{ color: variance >= 0 ? 'var(--sage)' : 'var(--red)', fontWeight: 500 }}>
                          {variance >= 0 ? '+' : ''}{fmt(variance)}
                        </span>
                      ) : <span style={{ color: 'var(--gray-400)' }}>—</span>}
                    </td>
                    <td>
                      {actual !== null
                        ? actual >= planned
                          ? <span className="badge badge-green">On track</span>
                          : <span className="badge badge-red">Under</span>
                        : <span className="badge badge-navy">Pending</span>
                      }
                    </td>
                  </tr>
                );
              })}

              {loanPlanned > 0 && (
                <tr style={{ background: 'rgba(245,237,228,0.4)' }}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>📋</span>
                      <span style={{ fontWeight: 500 }}>Student loans</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>Paydown</div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 500 }}>{fmt(loanPlanned)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <input
                      className="input"
                      style={{ width: 90, padding: '4px 8px', fontSize: 13, background: 'var(--amber-light)', textAlign: 'right' }}
                      type="number"
                      placeholder="—"
                      value={loanActuals[activeMonth] !== undefined ? loanActuals[activeMonth] : ''}
                      onChange={e => onUpdateLoanActual(activeMonth, parseFloat(e.target.value) || 0)}
                    />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {loanActuals[activeMonth] !== undefined ? (
                      <span style={{ color: loanActuals[activeMonth] >= loanPlanned ? 'var(--sage)' : 'var(--red)', fontWeight: 500 }}>
                        {loanActuals[activeMonth] >= loanPlanned ? '+' : ''}{fmt(loanActuals[activeMonth] - loanPlanned)}
                      </span>
                    ) : <span style={{ color: 'var(--gray-400)' }}>—</span>}
                  </td>
                  <td>
                    {loanActuals[activeMonth] !== undefined
                      ? loanActuals[activeMonth] >= loanPlanned
                        ? <span className="badge badge-green">On track</span>
                        : <span className="badge badge-red">Under</span>
                      : <span className="badge badge-navy">Pending</span>
                    }
                  </td>
                </tr>
              )}

              {/* Total row */}
              <tr style={{ background: 'var(--navy)', color: 'white' }}>
                <td style={{ fontWeight: 600, color: 'white' }}>Total</td>
                <td style={{ textAlign: 'right', fontWeight: 600, color: 'white' }}>{fmt(totalPlanned)}</td>
                <td style={{ textAlign: 'right' }}>
                  <span style={{ color: remaining < 0 ? '#ff9999' : 'rgba(255,255,255,0.6)', fontSize: 12 }}>
                    {remaining < 0 ? `Over by ${fmt(Math.abs(remaining))}` : `${fmt(remaining)} free`}
                  </span>
                </td>
                <td />
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
