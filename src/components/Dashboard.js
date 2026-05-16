import React, { useState, useMemo } from 'react';
import WithdrawModal from './WithdrawModal';

const fmt = (n) => '$' + Math.round(n).toLocaleString();
const pct = (cur, tgt) => Math.min(100, Math.round((cur / tgt) * 100));

const TIER_LABELS = {
  1: 'Tier 1 — Hard deadlines',
  2: 'Tier 2 — Time sensitive',
  3: 'Tier 3 — Race to fund',
  4: 'Tier 4 — Build over time',
};

const URGENCY_COLORS = {
  urgent: 'urgent',
  high: 'urgent',
  medium: 'on-track',
  low: '',
  none: 'funded',
};

function getProgressColor(p) {
  if (p >= 100) return 'green';
  if (p >= 60) return 'amber';
  return 'red';
}

export default function Dashboard({ funds, withdrawals, onSelectFund, onWithdraw, onDeposit, getRebalanceSuggestion }) {
  const [withdrawFund, setWithdrawFund] = useState(null);
  const [filter, setFilter] = useState('all');

  const totalTarget = useMemo(() => funds.reduce((s, f) => s + f.target, 0), [funds]);
  const totalCurrent = useMemo(() => funds.reduce((s, f) => s + f.current, 0), [funds]);
  const fundedCount = useMemo(() => funds.filter(f => f.current >= f.target).length, [funds]);
  const totalWithdrawn = useMemo(() => withdrawals.reduce((s, w) => s + w.amount, 0), [withdrawals]);

  const grouped = useMemo(() => {
    const tiers = [1, 2, 3, 4];
    return tiers.map(tier => ({
      tier,
      label: TIER_LABELS[tier],
      funds: funds.filter(f => {
        if (f.tier !== tier) return false;
        if (filter === 'funded') return f.current >= f.target;
        if (filter === 'needs') return f.current < f.target;
        return true;
      }),
    })).filter(g => g.funds.length > 0);
  }, [funds, filter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-16">
        <div>
          <h1 className="section-heading">Overview</h1>
          <p className="section-sub">Tap any fund to log a withdrawal, deposit, or adjust the plan</p>
        </div>
        <div className="flex gap-8">
          {['all','funded','needs'].map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'funded' ? '✓ Funded' : 'Needs funding'}
            </button>
          ))}
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total saved</div>
          <div className="stat-value">{fmt(totalCurrent)}</div>
          <div className="stat-sub">of {fmt(totalTarget)} target</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall progress</div>
          <div className="stat-value">{pct(totalCurrent, totalTarget)}%</div>
          <div className="stat-sub">{fundedCount} of {funds.length} funds complete</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Remaining gap</div>
          <div className="stat-value" style={{color: 'var(--red)'}}>{fmt(Math.max(0, totalTarget - totalCurrent))}</div>
          <div className="stat-sub">across all funds</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total withdrawn</div>
          <div className="stat-value">{fmt(totalWithdrawn)}</div>
          <div className="stat-sub">{withdrawals.length} transaction{withdrawals.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      {grouped.map(({ tier, label, funds: tierFunds }) => (
        <div key={tier}>
          <div className="tier-section-label">{label}</div>
          <div className="fund-grid mb-20">
            {tierFunds.map(fund => {
              const p = pct(fund.current, fund.target);
              const cardClass = fund.current >= fund.target ? 'funded' : URGENCY_COLORS[fund.deadlineUrgency] || '';
              return (
                <div
                  key={fund.id}
                  className={`fund-card ${cardClass}`}
                  onClick={() => onSelectFund(fund)}
                >
                  <div className="fund-card-top">
                    <div>
                      <div className="flex items-center gap-8 mb-8">
                        <span className="fund-emoji">{fund.emoji}</span>
                        <div>
                          <div className="fund-name">{fund.name}</div>
                          <div className="fund-deadline">{fund.deadline}</div>
                        </div>
                      </div>
                    </div>
                    {fund.current >= fund.target
                      ? <span className="badge badge-green">✓</span>
                      : fund.deadlineUrgency === 'urgent'
                        ? <span className="badge badge-red">Urgent</span>
                        : fund.deadlineUrgency === 'high'
                          ? <span className="badge badge-amber">Priority</span>
                          : null
                    }
                  </div>

                  <div className="fund-amounts">
                    <span className="fund-current">{fmt(fund.current)}</span>
                    <span className="fund-target">/ {fmt(fund.target)}</span>
                  </div>

                  <div className={`fund-pct ${getProgressColor(p) === 'green' ? 'text-green' : getProgressColor(p) === 'amber' ? 'text-amber' : 'text-red'}`}>
                    {p}% funded
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill ${getProgressColor(p)}`}
                      style={{ width: `${p}%` }}
                    />
                  </div>

                  {fund.note && (
                    <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 8, lineHeight: 1.4 }}>
                      {fund.note}
                    </div>
                  )}

                  <div className="flex gap-8 mt-12" onClick={e => e.stopPropagation()}>
                    <button
                      className="btn btn-outline btn-sm w-full"
                      onClick={() => setWithdrawFund(fund)}
                      disabled={fund.current <= 0}
                    >
                      Withdraw
                    </button>
                    <button
                      className="btn btn-gold btn-sm w-full"
                      onClick={() => onSelectFund(fund)}
                    >
                      Details →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {withdrawFund && (
        <WithdrawModal
          fund={withdrawFund}
          onClose={() => setWithdrawFund(null)}
          onWithdraw={(amount, reason, date) => {
            onWithdraw(withdrawFund.id, amount, reason, date);
            setWithdrawFund(null);
          }}
          suggestion={getRebalanceSuggestion(withdrawFund.id, 0)}
        />
      )}
    </div>
  );
}
