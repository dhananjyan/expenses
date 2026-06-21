'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, Edit2, Trash2, Calendar, Receipt, 
  PiggyBank, X, Loader2, Landmark, TrendingUp, TrendingDown,
  ArrowRight, ArrowUpRight, ArrowDownLeft, Clock
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { format, differenceInDays } from 'date-fns';

interface SavingsGoal {
  _id: string;
  name: string;
  targetAmount: number;
  targetDate?: string;
  currentAmount: number;
  createdAt: string;
}

interface SavingsTransaction {
  _id: string;
  goalId: string;
  amount: number;
  type: 'deposit' | 'withdrawal';
  date: string;
  note?: string;
  createdBy?: {
    username: string;
    displayName: string;
  };
}

export default function SavingsPage() {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected Goal & Transactions State
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [transactions, setTransactions] = useState<SavingsTransaction[]>([]);
  const [txsLoading, setTxsLoading] = useState(false);

  // Goal Modal State
  const [isGoalOpen, setIsGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTargetAmount, setGoalTargetAmount] = useState('');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [goalError, setGoalError] = useState('');
  const [goalSubmitting, setGoalSubmitting] = useState(false);

  // Transaction Modal State
  const [isTxOpen, setIsTxOpen] = useState(false);
  const [txType, setTxType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState('');
  const [txSubmitting, setTxSubmitting] = useState(false);

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/savings/goals');
      if (!res.ok) throw new Error('Failed to fetch savings goals');
      const data = await res.json();
      setGoals(data);
      
      // Keep selected goal object updated in state
      if (selectedGoal) {
        const updated = data.find((g: SavingsGoal) => g._id === selectedGoal._id);
        if (updated) setSelectedGoal(updated);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [selectedGoal]);

  const fetchTransactions = useCallback(async (goalId: string) => {
    try {
      setTxsLoading(true);
      const res = await fetch(`/api/savings/transactions?goalId=${goalId}`);
      if (!res.ok) throw new Error('Failed to fetch transactions');
      const data = await res.json();
      setTransactions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTxsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleSelectGoal = (goal: SavingsGoal) => {
    setSelectedGoal(goal);
    fetchTransactions(goal._id);
  };

  const openAddGoalModal = () => {
    setEditingGoal(null);
    setGoalName('');
    setGoalTargetAmount('');
    setGoalTargetDate('');
    setGoalError('');
    setIsGoalOpen(true);
  };

  const openEditGoalModal = (goal: SavingsGoal, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTargetAmount(goal.targetAmount.toString());
    setGoalTargetDate(goal.targetDate ? format(new Date(goal.targetDate), 'yyyy-MM-dd') : '');
    setGoalError('');
    setIsGoalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmt = parseFloat(goalTargetAmount);

    if (!goalName.trim()) {
      setGoalError('Name is required');
      return;
    }
    if (isNaN(targetAmt) || targetAmt <= 0) {
      setGoalError('Please enter a target amount greater than 0');
      return;
    }

    setGoalSubmitting(true);
    setGoalError('');

    const url = editingGoal 
      ? `/api/savings/goals/${editingGoal._id}` 
      : '/api/savings/goals';
    const method = editingGoal ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: goalName.trim(),
          targetAmount: targetAmt,
          targetDate: goalTargetDate || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save goal');

      setIsGoalOpen(false);
      fetchGoals();
    } catch (err: unknown) {
      setGoalError(err instanceof Error ? err.message : 'Error saving goal');
    } finally {
      setGoalSubmitting(false);
    }
  };

  const handleDeleteGoal = async (goal: SavingsGoal, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete goal "${goal.name}"? This will also delete all its transactions.`)) {
      try {
        const res = await fetch(`/api/savings/goals/${goal._id}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to delete');
        }
        if (selectedGoal?._id === goal._id) setSelectedGoal(null);
        fetchGoals();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Error deleting goal');
      }
    }
  };

  const openTxModal = (type: 'deposit' | 'withdrawal') => {
    if (!selectedGoal) return;
    setTxType(type);
    setTxAmount('');
    setTxDate(format(new Date(), 'yyyy-MM-dd'));
    setTxNote('');
    setTxError('');
    setIsTxOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;

    const amt = parseFloat(txAmount);
    if (isNaN(amt) || amt <= 0) {
      setTxError('Please enter a valid amount greater than 0');
      return;
    }
    if (!txDate) {
      setTxError('Date is required');
      return;
    }

    setTxSubmitting(true);
    setTxError('');

    try {
      const res = await fetch('/api/savings/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalId: selectedGoal._id,
          amount: amt,
          type: txType,
          date: txDate,
          note: txNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save transaction');

      setIsTxOpen(false);
      await fetchGoals();
      fetchTransactions(selectedGoal._id);
    } catch (err: unknown) {
      setTxError(err instanceof Error ? err.message : 'Error saving transaction');
    } finally {
      setTxSubmitting(false);
    }
  };

  const totalSavedAcrossGoals = goals.reduce((sum, g) => sum + g.currentAmount, 0);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Savings</h1>
            <p className="text-slate-400 text-sm mt-1">
              Create target goals, allocate assets, and track deposits
            </p>
          </div>
          <button
            onClick={openAddGoalModal}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-600 active:scale-[0.98] transition-all text-white font-semibold rounded-2xl cursor-pointer shadow-md shadow-indigo-500/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Goal</span>
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-800 flex justify-between items-baseline">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Savings Combined</span>
          <span className="text-3xl font-extrabold text-indigo-400">₹{formatINR(totalSavedAcrossGoals)}</span>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl text-center text-red-250 text-sm">
          {error}
        </div>
      )}

      {/* Grid: Goal Cards vs Selected Goal Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Goals List */}
        <div className={`${selectedGoal ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-4 transition-all duration-300`}>
          <h2 className="font-extrabold text-white text-base">Savings Goals</h2>
          
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-slate-900/60 border border-slate-850 rounded-3xl p-5 h-44 animate-pulse"></div>
              ))}
            </div>
          ) : goals.length === 0 ? (
            <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-12 text-center">
              <PiggyBank className="w-12 h-12 text-slate-650 mx-auto mb-4" />
              <p className="text-slate-400 text-sm">No savings goals created yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {goals.map((goal) => {
                const percent = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
                const percentClamped = Math.min(percent, 100);
                const isSelected = selectedGoal?._id === goal._id;

                let countdownDays = null;
                if (goal.targetDate) {
                  countdownDays = differenceInDays(new Date(goal.targetDate), new Date());
                }

                return (
                  <div
                    key={goal._id}
                    onClick={() => handleSelectGoal(goal)}
                    className={`bg-slate-900 border rounded-3xl p-5 shadow-lg relative overflow-hidden cursor-pointer transition-all flex flex-col justify-between h-44 group ${
                      isSelected 
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20' 
                        : 'border-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <span className="font-extrabold text-white text-base block group-hover:text-indigo-400 transition-colors truncate">
                          {goal.name}
                        </span>
                        {countdownDays !== null && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-slate-400">
                            <Clock className="w-3 h-3 text-indigo-400" />
                            {countdownDays >= 0 ? `${countdownDays} days left` : 'Passed due'}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={(e) => openEditGoalModal(goal, e)}
                          className="p-1 text-slate-400 hover:text-indigo-400 rounded-lg hover:bg-slate-850"
                          aria-label="Edit savings goal"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteGoal(goal, e)}
                          className="p-1 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-850"
                          aria-label="Delete savings goal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-baseline text-xs font-mono font-bold mb-1">
                        <span className="text-white">₹{formatINR(goal.currentAmount, false)}</span>
                        <span className="text-slate-500">/ ₹{formatINR(goal.targetAmount, false)}</span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden mb-2">
                        <div 
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                          style={{ width: `${percentClamped}%` }}
                        />
                      </div>

                      <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-450">
                        <span>Progress</span>
                        <span>{percent.toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Selected Goal Ledger */}
        {selectedGoal && (
          <div className="lg:col-span-6 bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between h-[450px] animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex justify-between items-start mb-4 shrink-0">
              <div>
                <h3 className="font-extrabold text-white text-base">{selectedGoal.name} Details</h3>
                <p className="text-slate-455 text-xs mt-0.5">Deposits and withdrawals transaction history</p>
              </div>
              <button
                onClick={() => setSelectedGoal(null)}
                className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Deposit / Withdrawal Cards */}
            <div className="grid grid-cols-2 gap-3 mb-4 shrink-0">
              <button
                onClick={() => openTxModal('deposit')}
                className="flex items-center justify-center gap-2 py-3 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 rounded-2xl text-emerald-400 font-bold text-xs cursor-pointer transition-all active:scale-[0.98]"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Log Deposit</span>
              </button>
              <button
                onClick={() => openTxModal('withdrawal')}
                className="flex items-center justify-center gap-2 py-3 bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 rounded-2xl text-red-400 font-bold text-xs cursor-pointer transition-all active:scale-[0.98]"
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>Log Withdrawal</span>
              </button>
            </div>

            {/* Ledger Timeline */}
            <div className="flex-1 overflow-y-auto pr-1">
              {txsLoading ? (
                <div className="flex flex-col items-center justify-center h-48 gap-2">
                  <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  <span className="text-[11px] text-slate-500 font-semibold">Loading savings ledger...</span>
                </div>
              ) : transactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center p-6 h-48">
                  <PiggyBank className="w-8 h-8 text-slate-650 mb-2" />
                  <p className="text-slate-550 text-xs">No transaction history</p>
                  <p className="text-slate-650 text-[10px] mt-0.5">Use the deposit button above to allocate cash</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-850/60">
                  {transactions.map((tx) => {
                    const isDeposit = tx.type === 'deposit';
                    return (
                      <div key={tx._id} className="py-2.5 flex justify-between items-center gap-3">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`w-1.5 h-1.5 rounded-full inline-block shrink-0 ${isDeposit ? 'bg-emerald-400' : 'bg-red-400'}`} />
                            <span className="font-bold text-white text-xs capitalize">{tx.type}</span>
                            {tx.createdBy && (
                              <span className="text-[8px] font-semibold text-slate-500 bg-slate-950 px-1 py-0.2 rounded border border-slate-850/30">
                                {tx.createdBy.displayName}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-450 truncate max-w-[200px]">
                            {tx.note || <span className="text-slate-650 italic">no note</span>}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`font-mono text-xs font-bold block ${isDeposit ? 'text-emerald-400' : 'text-red-450'}`}>
                            {isDeposit ? '+' : '-'}₹{formatINR(tx.amount)}
                          </span>
                          <span className="text-[9px] text-slate-550 font-semibold">{format(new Date(tx.date), 'MMM d')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Goal Modal */}
      {isGoalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-slate-900 border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-bottom md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <PiggyBank className="w-5 h-5 text-indigo-400" />
                {editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h2>
              <button
                onClick={() => setIsGoalOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-455 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="p-6 space-y-5 overflow-y-auto" noValidate>
              {goalError && (
                <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl">
                  {goalError}
                </div>
              )}

              {/* Goal Name */}
              <div className="space-y-2">
                <label htmlFor="goal-name" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Goal Name
                </label>
                <input
                  id="goal-name"
                  type="text"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="e.g. New iPhone, Car Downpayment"
                  required
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-semibold"
                />
              </div>

              {/* Target Amount */}
              <div className="space-y-2">
                <label htmlFor="goal-target" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Target Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-lg font-bold">
                    ₹
                  </span>
                  <input
                    id="goal-target"
                    type="number"
                    value={goalTargetAmount}
                    onChange={(e) => setGoalTargetAmount(e.target.value)}
                    placeholder="0.00"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    className="w-full pl-9 pr-4 py-3 bg-slate-955/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-slate-100 placeholder-slate-650 font-bold transition-all text-sm"
                  />
                </div>
              </div>

              {/* Target Date */}
              <div className="space-y-2">
                <label htmlFor="goal-date" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                  Target Date (Optional)
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                  <input
                    id="goal-date"
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGoalOpen(false)}
                  className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-white font-medium rounded-xl transition-all cursor-pointer text-center text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={goalSubmitting}
                  className="flex-1 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-500/10 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {goalSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>{editingGoal ? 'Save Changes' : 'Create Goal'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      {isTxOpen && selectedGoal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-slate-900 border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-bottom md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                {txType === 'deposit' ? <TrendingUp className="w-5 h-5 text-emerald-450" /> : <TrendingDown className="w-5 h-5 text-red-450" />}
                Log {txType === 'deposit' ? 'Deposit' : 'Withdrawal'}
              </h2>
              <button
                onClick={() => setIsTxOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-455 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTx} className="p-6 space-y-5 overflow-y-auto" noValidate>
              {txError && (
                <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl">
                  {txError}
                </div>
              )}

              {/* Amount */}
              <div className="space-y-2">
                <label htmlFor="tx-amount" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-lg font-bold">
                    ₹
                  </span>
                  <input
                    id="tx-amount"
                    type="number"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="0.00"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    autoFocus
                    className="w-full pl-9 pr-4 py-3 bg-slate-955/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-slate-100 placeholder-slate-650 font-bold transition-all text-sm"
                  />
                </div>
              </div>

              {/* Date */}
              <div className="space-y-2">
                <label htmlFor="tx-date" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                  Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                  <input
                    id="tx-date"
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Note */}
              <div className="space-y-2">
                <label htmlFor="tx-note" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Note / Comments
                </label>
                <input
                  id="tx-note"
                  type="text"
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder="e.g. Allocation from freelance project"
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsTxOpen(false)}
                  className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-white font-medium rounded-xl transition-all cursor-pointer text-center text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={txSubmitting}
                  className={`flex-1 py-3.5 text-white font-semibold rounded-xl transition-all shadow-md text-sm flex items-center justify-center gap-2 cursor-pointer ${
                    txType === 'deposit' 
                      ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/10' 
                      : 'bg-red-500 hover:bg-red-600 shadow-red-500/10'
                  }`}
                >
                  {txSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Log {txType === 'deposit' ? 'Deposit' : 'Withdrawal'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
