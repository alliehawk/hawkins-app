import React, { useState, useCallback, useMemo } from 'react';
import { MONTHS, INITIAL_FUNDS, INITIAL_LOANS, MONTHLY_SAVINGS } from './data/funds';
import Dashboard from './components/Dashboard';
import FundDetail from './components/FundDetail';
import MonthlyView from './components/MonthlyView';
import LoanTracker from './components/LoanTracker';
import PaydayLog from './components/PaydayLog';
import './App.css';

const STORAGE_KEY = 'hawkins_tracker_v1';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export default function App() {
  const saved = loadState();

  const [funds, setFunds] = useState(saved?.funds ?? INITIAL_FUNDS);
  const [loans, setLoans] = useState(saved?.loans ?? INITIAL_LOANS);
  const [actuals, setActuals] = useState(saved?.actuals ?? {});
  const [loanActuals, setLoanActuals] = useState(saved?.loanActuals ?? {});
  const [paydays, setPaydays] = useState(saved?.paydays ?? []);
  const [withdrawals, setWithdrawals] = useState(saved?.withdrawals ?? []);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedFund, setSelectedFund] = useState(null);

  const persist = useCallback((patch) => {
    const next = {
      funds,
      loans,
      actuals,
      loanActuals,
      paydays,
      withdrawals,
      ...patch,
    };
    saveState(next);
  }, [funds, loans, actuals, loanActuals, paydays, withdrawals]);

  const updateActual = useCallback((fundId, monthId, value) => {
    const next = { ...actuals, [`${fundId}_${monthId}`]: value };
    setActuals(next);
    persist({ actuals: next });
  }, [actuals, persist]);

  const updateLoanActual = useCallback((monthId, value) => {
    const next = { ...loanActuals, [monthId]: value };
    setLoanActuals(next);
    persist({ loanActuals: next });
  }, [loanActuals, persist]);

  const addWithdrawal = useCallback((fundId, amount, reason, date) => {
    const fund = funds.find(f => f.id === fundId);
    if (!fund) return;
    const newBalance = Math.max(0, fund.current - amount);
    const nextFunds = funds.map(f =>
      f.id === fundId ? { ...f, current: newBalance } : f
    );
    const w = { id: Date.now(), fundId, amount, reason, date, balanceAfter: newBalance };
    const nextW = [...withdrawals, w];
    setFunds(nextFunds);
    setWithdrawals(nextW);
    persist({ funds: nextFunds, withdrawals: nextW });
  }, [funds, withdrawals, persist]);

  const addDeposit = useCallback((fundId, amount) => {
    const nextFunds = funds.map(f =>
      f.id === fundId ? { ...f, current: Math.min(f.target, f.current + amount) } : f
    );
    setFunds(nextFunds);
    persist({ funds: nextFunds });
  }, [funds, persist]);

  const updateFundPlan = useCallback((fundId, monthId, value) => {
    const nextFunds = funds.map(f =>
      f.id === fundId ? { ...f, plan: { ...f.plan, [monthId]: value } } : f
    );
    setFunds(nextFunds);
    persist({ funds: nextFunds });
  }, [funds, persist]);

  const addPayday = useCallback((date, amount) => {
    const nextPaydays = [...paydays, { id: Date.now(), date, amount }].sort((a, b) => new Date(a.date) - new Date(b.date));
    setPaydays(nextPaydays);
    persist({ paydays: nextPaydays });
  }, [paydays, persist]);

  // Rebalance suggestion after withdrawal
  const getRebalanceSuggestion = useCallback((fundId, withdrawalAmount) => {
    const fund = funds.find(f => f.id === fundId);
    if (!fund) return null;
    const newBalance = Math.max(0, fund.current - withdrawalAmount);
    const gap = fund.target - newBalance;
    if (gap <= 0) return { message: 'Still fully funded — no adjustment needed.', adjustments: [] };

    // Find remaining months with room
    const currentMonthIdx = new Date().getMonth() >= 5 ? new Date().getMonth() - 5 : 0;
    const remainingMonths = MONTHS.slice(currentMonthIdx);
    const monthsWithRoom = remainingMonths.filter(m => {
      const planned = fund.plan[m.id] || 0;
      const fundTotal = funds.reduce((s, f2) => s + (f2.plan[m.id] || 0), 0);
      const loanTotal = INITIAL_LOANS.plan[m.id] || 0;
      return (fundTotal + loanTotal) < MONTHLY_SAVINGS;
    });

    if (monthsWithRoom.length === 0) {
      return {
        message: `You need to recover $${gap.toLocaleString()} for ${fund.name}. Your plan is fully allocated — consider reducing another fund's contribution temporarily.`,
        adjustments: [],
        gap,
      };
    }

    const perMonth = Math.ceil(gap / monthsWithRoom.length);
    return {
      message: `To recover $${gap.toLocaleString()} for ${fund.name}, add ~$${perMonth.toLocaleString()}/month across ${monthsWithRoom.length} available months.`,
      adjustments: monthsWithRoom.map(m => ({ monthId: m.id, monthLabel: m.label, add: perMonth })),
      gap,
      perMonth,
    };
  }, [funds]);

  const totalAllocatedPerMonth = useMemo(() => {
    return MONTHS.reduce((acc, m) => {
      acc[m.id] = funds.reduce((s, f) => s + (f.plan[m.id] || 0), 0) + (loans.plan[m.id] || 0);
      return acc;
    }, {});
  }, [funds, loans]);

  const tabs = [
    { id: 'dashboard', label: 'Overview' },
    { id: 'monthly', label: 'Monthly Plan' },
    { id: 'loans', label: 'Loan Tracker' },
    { id: 'paydays', label: 'Payday Log' },
  ];

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="header-brand">
            <div className="brand-mark">H</div>
            <div>
              <div className="brand-name">Hawkins Tracker</div>
              <div className="brand-sub">Sinking Funds · Payoff · Paydays</div>
            </div>
          </div>
          <div className="monthly-budget-pill">
            <span className="pill-label">Monthly savings</span>
            <span className="pill-value">${MONTHLY_SAVINGS.toLocaleString()}</span>
          </div>
        </div>
        <nav className="app-nav">
          {tabs.map(t => (
            <button
              key={t.id}
              className={`nav-tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => { setActiveTab(t.id); setSelectedFund(null); }}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {activeTab === 'dashboard' && !selectedFund && (
          <Dashboard
            funds={funds}
            withdrawals={withdrawals}
            onSelectFund={(f) => { setSelectedFund(f); }}
            onWithdraw={addWithdrawal}
            onDeposit={addDeposit}
            getRebalanceSuggestion={getRebalanceSuggestion}
            totalAllocatedPerMonth={totalAllocatedPerMonth}
          />
        )}
        {activeTab === 'dashboard' && selectedFund && (
          <FundDetail
            fund={funds.find(f => f.id === selectedFund.id) || selectedFund}
            withdrawals={withdrawals.filter(w => w.fundId === selectedFund.id)}
            actuals={actuals}
            onBack={() => setSelectedFund(null)}
            onWithdraw={addWithdrawal}
            onDeposit={addDeposit}
            onUpdatePlan={updateFundPlan}
            onUpdateActual={updateActual}
            getRebalanceSuggestion={getRebalanceSuggestion}
          />
        )}
        {activeTab === 'monthly' && (
          <MonthlyView
            funds={funds}
            loans={loans}
            actuals={actuals}
            loanActuals={loanActuals}
            onUpdateActual={updateActual}
            onUpdateLoanActual={updateLoanActual}
            onUpdatePlan={updateFundPlan}
            totalAllocatedPerMonth={totalAllocatedPerMonth}
          />
        )}
        {activeTab === 'loans' && (
          <LoanTracker
            loans={loans}
            loanActuals={loanActuals}
            withdrawals={withdrawals}
            onUpdateActual={updateLoanActual}
          />
        )}
        {activeTab === 'paydays' && (
          <PaydayLog
            paydays={paydays}
            funds={funds}
            onAddPayday={addPayday}
            totalAllocatedPerMonth={totalAllocatedPerMonth}
          />
        )}
      </main>
    </div>
  );
}
