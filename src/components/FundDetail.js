import React, { useState } from 'react';
import { MONTHS } from '../data/funds';
import WithdrawModal from './WithdrawModal';

const fmt = (n) => '$' + Math.round(n).toLocaleString();
const pct = (cur, tgt) => Math.min(100, Math.round((cur / tgt) * 100));

export default function FundDetail({ fund, withdrawals, actuals, onBack, onWithdraw, onDeposit, onUpdatePlan, onUpdateActual, getRebalanceSuggestion }) {
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [depositAmt, setDepositAmt] = useState('');
  const [editingPlan, setEditingPlan] = useState(null);
  const [editVal, setEditVal] = useState('');

  const p = pct(fund.current, fund.target);

  const handleDeposit = () => {
    const n = parseFloat(depositAmt);
    if (n > 0) { onDeposit(fund.id, n); setDepositAmt(''); }
  };

  const handlePlanEdit = (monthId, val) => {
    const n = parseFloat(val) || 0;
    onUpdatePlan(fund.id, monthId, n);
    setEditingPlan(null);
  };

  // Running balance through months
  let runningBalance = fund.current;

  return (
    <div>
      <button className="btn btn-ghost mb-16" onClick={onBack}>← Back to overview</button>

      <div className="card mb-20">
        <div className="card-header">
          <div>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{fund.emoji}</div>
            <div className="card-title">{fund.name}</div>
            <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>{fund.deadline} · {fund.note}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            {fund.current >= fund.target
              ? <span className="badge badge-green" style={{ fontSize: 13 }}>Fully funded</span>
              : <span className="badge badge-amber" style={{ fontSize: 13 }}>{p}% funded</span>
            }
          </div>
        </div>
        <div className="card-body">
          <div className="stat-grid" style={{ marginBottom: 16 }}>
            <div className="stat-card">
              <div className="stat-label">Current balance</div>
              <div className="stat-value">{fmt(fund.current)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Target</div>
              <div className="stat-value">{fmt(fund.target)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Gap remaining</div>
              <div className="stat-value" style={{ color: fund.current >= fund.target ? 'var(--sage)' : 'var(--red)' }}>
                {fund.current >= fund.target ? '—' : fmt(fund.target - fund.current)}
              </div>
            </div>
          </div>

          <div className="progress-track" style={{ height: 10, marginBottom: 16 }}>
            <div className={`progress-fill ${p >= 100 ? 'green' : p >= 60 ? 'amber' : 'red'}`} style={{ width: `${p}%` }} />
          </div>

          <div className="flex gap-8">
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Quick deposit</label>
              <input
                className="input"
                type="number"
                placeholder="Amount"
                value={depositAmt}
                onChange={e => setDepositAmt(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <button className="btn btn-gold" onClick={handleDeposit} disabled={!depositAmt || parseFloat(depositAmt) <= 0}>
                Deposit
              </button>
              <button className="btn btn-danger" onClick={() => setShowWithdraw(true)} disabled={fund.current <= 0}>
                Withdraw
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly plan */}
      <div className="card mb-20">
        <div className="card-header">
          <div className="card-title">Monthly contribution plan</div>
          <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>Click a planned amount to edit</div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Planned</th>
                <th>Actual</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {MONTHS.map(m => {
                const planned = fund.plan[m.id] || 0;
                const actualKey = `${fund.id}_${m.id}`;
                const actual = actuals[actualKey] !== undefined ? actuals[actualKey] : null;
                const used = actual !== null ? actual : planned;
                runningBalance += used;
                const bal = runningBalance;
                const isEditing = editingPlan === m.id;

                return (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 500 }}>{m.label}</td>
                    <td
                      style={{ cursor: 'pointer', color: 'var(--navy)', fontWeight: 500 }}
                      onClick={() => { setEditingPlan(m.id); setEditVal(String(planned)); }}
                      title="Click to edit"
                    >
                      {isEditing ? (
                        <input
                          className="input"
                          style={{ width: 80, padding: '4px 8px', fontSize: 13 }}
                          type="number"
                          value={editVal}
                          autoFocus
                          onChange={e => setEditVal(e.target.value)}
                          onBlur={() => handlePlanEdit(m.id, editVal)}
                          onKeyDown={e => { if (e.key === 'Enter') handlePlanEdit(m.id, editVal); if (e.key === 'Escape') setEditingPlan(null); }}
                        />
                      ) : (
                        <span style={{ textDecoration: 'underline dotted', color: 'var(--navy)' }}>{fmt(planned)}</span>
                      )}
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ width: 90, padding: '4px 8px', fontSize: 13, background: 'var(--amber-light)' }}
                        type="number"
                        placeholder="—"
                        value={actual !== null ? actual : ''}
                        onChange={e => onUpdateActual(fund.id, m.id, parseFloat(e.target.value) || 0)}
                      />
                    </td>
                    <td style={{ fontWeight: 500, color: bal >= fund.target ? 'var(--sage)' : 'var(--gray-800)' }}>
                      {fmt(bal)}
                    </td>
                    <td>
                      {bal >= fund.target
                        ? <span className="badge badge-green">Funded</span>
                        : actual !== null && actual < planned
                          ? <span className="badge badge-red">Under</span>
                          : actual !== null && actual >= planned
                            ? <span className="badge badge-green">On track</span>
                            : <span className="badge badge-navy">Planned</span>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Withdrawal history */}
      {withdrawals.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Withdrawal history</div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Reason</th>
                  <th>Balance after</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map(w => (
                  <tr key={w.id}>
                    <td style={{ color: 'var(--gray-600)' }}>{w.date}</td>
                    <td style={{ color: 'var(--red)', fontWeight: 500 }}>−{fmt(w.amount)}</td>
                    <td>{w.reason}</td>
                    <td>{fmt(w.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showWithdraw && (
        <WithdrawModal
          fund={fund}
          onClose={() => setShowWithdraw(false)}
          onWithdraw={(amount, reason, date) => {
            onWithdraw(fund.id, amount, reason, date);
            setShowWithdraw(false);
          }}
          getRebalanceSuggestion={getRebalanceSuggestion}
        />
      )}
    </div>
  );
}
