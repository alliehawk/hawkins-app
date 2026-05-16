import React, { useState } from 'react';

const fmt = (n) => '$' + Math.round(n).toLocaleString();

export default function WithdrawModal({ fund, onClose, onWithdraw, getRebalanceSuggestion }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showSuggestion, setShowSuggestion] = useState(false);

  const numAmount = parseFloat(amount) || 0;
  const suggestion = numAmount > 0 && getRebalanceSuggestion
    ? getRebalanceSuggestion(fund.id, numAmount)
    : null;

  const balanceAfter = Math.max(0, fund.current - numAmount);
  const pctAfter = Math.min(100, Math.round((balanceAfter / fund.target) * 100));

  const handleSubmit = () => {
    if (!numAmount || numAmount <= 0) return;
    onWithdraw(numAmount, reason || 'No reason provided', date);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {fund.emoji} Withdraw from {fund.name}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 8, padding: '10px 12px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', fontSize: 13 }}>
            <span style={{ color: 'var(--gray-600)' }}>Current balance:</span>
            <strong style={{ color: 'var(--navy)' }}>{fmt(fund.current)}</strong>
            {numAmount > 0 && (
              <>
                <span style={{ color: 'var(--gray-400)' }}>→</span>
                <strong style={{ color: balanceAfter >= fund.target ? 'var(--sage)' : balanceAfter > 0 ? 'var(--amber)' : 'var(--red)' }}>
                  {fmt(balanceAfter)} ({pctAfter}%)
                </strong>
              </>
            )}
          </div>

          <div className="input-group">
            <label className="input-label">Amount withdrawn</label>
            <input
              className="input"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={e => { setAmount(e.target.value); setShowSuggestion(false); }}
              min={0}
              max={fund.current}
            />
          </div>

          <div className="input-group">
            <label className="input-label">What was it for?</label>
            <input
              className="input"
              type="text"
              placeholder={`e.g. Rooster boarding, A/C checkup...`}
              value={reason}
              onChange={e => setReason(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Date</label>
            <input
              className="input"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
            />
          </div>

          {numAmount > 0 && suggestion && (
            <div>
              <button
                className="btn btn-outline btn-sm w-full"
                onClick={() => setShowSuggestion(!showSuggestion)}
              >
                {showSuggestion ? 'Hide' : 'Show'} rebalance suggestion
              </button>
              {showSuggestion && (
                <div className="rebalance-box mt-8">
                  <div className="rebalance-title">How to recover</div>
                  <div className="rebalance-text">{suggestion.message}</div>
                  {suggestion.adjustments?.length > 0 && (
                    <div style={{ marginTop: 8, fontSize: 12 }}>
                      {suggestion.adjustments.slice(0, 3).map(a => (
                        <div key={a.monthId} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px solid var(--blush-deep)' }}>
                          <span style={{ color: 'var(--gray-600)' }}>{a.monthLabel}</span>
                          <span style={{ fontWeight: 600, color: 'var(--navy)' }}>+{fmt(a.add)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-danger"
            onClick={handleSubmit}
            disabled={!numAmount || numAmount <= 0}
          >
            Log withdrawal
          </button>
        </div>
      </div>
    </div>
  );
}
