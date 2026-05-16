import React, { useState, useMemo } from 'react';
import { MONTHLY_SAVINGS } from '../data/funds';

const fmt = (n) => '$' + Math.round(n).toLocaleString();

const PAYDAY_AMOUNT = 4700; // net per check

export default function PaydayLog({ paydays, funds, onAddPayday, totalAllocatedPerMonth }) {
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState(String(PAYDAY_AMOUNT));
  const [note, setNote] = useState('');

  const handleAdd = () => {
    if (!date) return;
    onAddPayday(date, parseFloat(amount) || PAYDAY_AMOUNT, note);
    setDate('');
    setNote('');
  };

  const totalPaid = useMemo(() => paydays.reduce((s, p) => s + p.amount, 0), [paydays]);
  const checksLogged = paydays.length;
  const monthsOfSavings = checksLogged > 0 ? Math.floor(checksLogged / 2) : 0;

  return (
    <div>
      <h1 className="section-heading">Payday Log</h1>
      <p className="section-sub">Log each paycheck so you can track total inflow and verify your allocation plan is on target</p>

      <div className="stat-grid mb-20">
        <div className="stat-card">
          <div className="stat-label">Net per check</div>
          <div className="stat-value">{fmt(PAYDAY_AMOUNT)}</div>
          <div className="stat-sub">Expected (pre-deductions settled)</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Checks logged</div>
          <div className="stat-value">{checksLogged}</div>
          <div className="stat-sub">~{monthsOfSavings} full months</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total net received</div>
          <div className="stat-value">{fmt(totalPaid)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Monthly savings target</div>
          <div className="stat-value">{fmt(MONTHLY_SAVINGS)}</div>
          <div className="stat-sub">Shared savings allocation</div>
        </div>
      </div>

      {/* Log a payday */}
      <div className="card mb-20">
        <div className="card-header">
          <div className="card-title">Log a paycheck</div>
        </div>
        <div className="card-body">
          <div className="flex gap-12" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="input-group" style={{ flex: '1 1 140px' }}>
              <label className="input-label">Payday date</label>
              <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="input-group" style={{ flex: '1 1 120px' }}>
              <label className="input-label">Net amount</label>
              <input className="input" type="number" value={amount} onChange={e => setAmount(e.target.value)} />
            </div>
            <div className="input-group" style={{ flex: '2 1 180px' }}>
              <label className="input-label">Note (optional)</label>
              <input className="input" type="text" placeholder="e.g. First full check with deductions" value={note} onChange={e => setNote(e.target.value)} />
            </div>
            <div>
              <button className="btn btn-gold" onClick={handleAdd} disabled={!date}>Log payday</button>
            </div>
          </div>
        </div>
      </div>

      {/* Payday history */}
      {paydays.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Payday history</div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Net received</th>
                  <th>Note</th>
                  <th>Allocation check</th>
                </tr>
              </thead>
              <tbody>
                {paydays.map((p, idx) => {
                  const twoCheckTotal = idx % 2 === 1 ? paydays[idx].amount + paydays[idx - 1].amount : null;
                  return (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--gray-400)', fontSize: 12 }}>{idx + 1}</td>
                      <td style={{ fontWeight: 500 }}>{p.date}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--navy)' }}>{fmt(p.amount)}</td>
                      <td style={{ color: 'var(--gray-600)', fontSize: 13 }}>{p.note || '—'}</td>
                      <td>
                        {twoCheckTotal !== null ? (
                          <span style={{ fontSize: 12 }}>
                            2-check total:{' '}
                            <strong style={{ color: twoCheckTotal >= MONTHLY_SAVINGS * 2 ? 'var(--sage)' : 'var(--amber)' }}>
                              {fmt(twoCheckTotal)}
                            </strong>
                            {' '}→ savings: <strong>{fmt(MONTHLY_SAVINGS)}</strong>
                          </span>
                        ) : (
                          <span style={{ color: 'var(--gray-400)', fontSize: 12 }}>Waiting for 2nd check</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>💸</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--navy)', marginBottom: 4 }}>No paydays logged yet</div>
            <div style={{ fontSize: 13, color: 'var(--gray-400)' }}>Log your first paycheck above to start tracking your inflow</div>
          </div>
        </div>
      )}

      {/* Routing reminder */}
      <div className="card mt-16">
        <div className="card-header">
          <div className="card-title">Your routing plan</div>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            {[
              { label: 'Personal Savings — DH', amount: 325, note: 'Per check' },
              { label: 'Personal Savings — AH', amount: 325, note: 'Per check' },
              { label: 'Personal Checking — DH', amount: 175, note: 'Per check' },
              { label: 'Personal Checking — AH', amount: 175, note: 'Per check' },
              { label: 'Shared Savings', amount: 1500, note: 'Per check' },
              { label: 'Shared Checking (bills)', amount: 2200, note: 'Per check' },
            ].map(r => (
              <div key={r.label} style={{ padding: '12px 14px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-100)' }}>
                <div style={{ fontSize: 11, color: 'var(--gray-400)', marginBottom: 4 }}>{r.note}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--navy)', marginBottom: 2 }}>{fmt(r.amount)}</div>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--gray-600)' }}>{r.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
