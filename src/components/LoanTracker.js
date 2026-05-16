import React, { useMemo } from 'react';
import { MONTHS, INITIAL_LOANS } from '../data/funds';

const fmt = (n) => '$' + Math.round(n).toLocaleString();

export default function LoanTracker({ loans, loanActuals, withdrawals, onUpdateActual }) {
  const rows = useMemo(() => {
    let balance = loans.balance;
    return MONTHS.map(m => {
      const planned = loans.plan[m.id] || 0;
      const actual = loanActuals[m.id] !== undefined ? loanActuals[m.id] : null;
      const payment = actual !== null ? actual : planned;
      const monthlyRate = loans.rate / 12;
      const interest = balance * monthlyRate;
      const closing = Math.max(0, balance + interest - payment);
      const row = { month: m, opening: balance, interest, planned, actual, payment, closing };
      balance = closing;
      return row;
    });
  }, [loans, loanActuals]);

  const totalPlanned = rows.reduce((s, r) => s + r.planned, 0);
  const totalActual = Object.values(loanActuals).reduce((s, v) => s + v, 0);
  const finalBalance = rows[rows.length - 1]?.closing ?? loans.balance;
  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);

  return (
    <div>
      <h1 className="section-heading">Loan Tracker</h1>
      <p className="section-sub">Student loan paydown — enter actual payments to update the running balance</p>

      <div className="stat-grid mb-20">
        <div className="stat-card">
          <div className="stat-label">Starting balance</div>
          <div className="stat-value">{fmt(loans.balance)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Projected balance (Mar 2027)</div>
          <div className="stat-value" style={{ color: 'var(--sage)' }}>{fmt(finalBalance)}</div>
          <div className="stat-sub">After all planned payments</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total planned payments</div>
          <div className="stat-value">{fmt(totalPlanned)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Interest accruing</div>
          <div className="stat-value" style={{ color: 'var(--amber)' }}>{fmt(totalInterest)}</div>
          <div className="stat-sub">At {(loans.rate * 100).toFixed(1)}% annual</div>
        </div>
      </div>

      <div className="alert alert-navy mb-20">
        <strong>After March 2027:</strong> {fmt(finalBalance)} remaining. With your $600/mo car payment freed up after the Accord is paid, you can accelerate payoff significantly through the rest of 2027.
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Month-by-month paydown</div>
          <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>Enter actual payments in yellow cells</div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th style={{ textAlign: 'right' }}>Opening balance</th>
                <th style={{ textAlign: 'right' }}>Interest</th>
                <th style={{ textAlign: 'right' }}>Planned payment</th>
                <th style={{ textAlign: 'right' }}>Actual payment</th>
                <th style={{ textAlign: 'right' }}>Closing balance</th>
                <th>Variance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const variance = r.actual !== null ? r.actual - r.planned : null;
                return (
                  <tr key={r.month.id}>
                    <td style={{ fontWeight: 500 }}>{r.month.label}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(r.opening)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--amber)' }}>{fmt(r.interest)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 500, color: r.planned > 0 ? 'var(--navy)' : 'var(--gray-400)' }}>
                      {r.planned > 0 ? fmt(r.planned) : '—'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <input
                        className="input"
                        style={{ width: 100, padding: '4px 8px', fontSize: 13, background: 'var(--amber-light)', textAlign: 'right' }}
                        type="number"
                        placeholder="—"
                        value={r.actual !== null ? r.actual : ''}
                        onChange={e => onUpdateActual(r.month.id, parseFloat(e.target.value) || 0)}
                      />
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: r.closing < r.opening ? 'var(--sage)' : 'var(--gray-800)' }}>
                      {fmt(r.closing)}
                    </td>
                    <td>
                      {variance !== null ? (
                        <span style={{ color: variance >= 0 ? 'var(--sage)' : 'var(--red)', fontWeight: 500, fontSize: 13 }}>
                          {variance >= 0 ? '+' : ''}{fmt(variance)}
                        </span>
                      ) : r.planned > 0 ? (
                        <span className="badge badge-navy">Pending</span>
                      ) : (
                        <span style={{ color: 'var(--gray-400)' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
