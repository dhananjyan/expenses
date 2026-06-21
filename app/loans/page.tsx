'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, Edit2, Trash2, Calendar, Receipt, 
  HandCoins, X, Loader2, ArrowUpRight, CheckCircle2, AlertCircle
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { format, differenceInDays } from 'date-fns';

interface Loan {
  _id: string;
  friendName: string;
  amount: number;
  dateLent: string;
  dueDate?: string;
  status: 'outstanding' | 'partially_repaid' | 'fully_repaid';
  note?: string;
  totalRepaid: number;
  balance: number;
  createdBy?: {
    username: string;
    displayName: string;
  };
}

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add Loan Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanDateLent, setLoanDateLent] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loanDueDate, setLoanDueDate] = useState('');
  const [loanNote, setLoanNote] = useState('');
  const [addError, setAddError] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Repayment Modal
  const [isRepayOpen, setIsRepayOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayDate, setRepayDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [repayNote, setRepayNote] = useState('');
  const [repayError, setRepayError] = useState('');
  const [repaySubmitting, setRepaySubmitting] = useState(false);

  const fetchLoans = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/loans');
      if (!res.ok) throw new Error('Failed to fetch loans');
      const data = await res.json();
      setLoans(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLoans();
  }, [fetchLoans]);

  const handleCreateLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(loanAmount);

    if (!friendName.trim()) {
      setAddError('Friend name is required');
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      setAddError('Please enter an amount greater than 0');
      return;
    }

    setAddSubmitting(true);
    setAddError('');

    try {
      const res = await fetch('/api/loans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          friendName: friendName.trim(),
          amount: amt,
          dateLent: loanDateLent,
          dueDate: loanDueDate || undefined,
          note: loanNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save loan');

      setIsAddOpen(false);
      setFriendName('');
      setLoanAmount('');
      setLoanDueDate('');
      setLoanNote('');
      fetchLoans();
    } catch (err: unknown) {
      setAddError(err instanceof Error ? err.message : 'Error saving loan');
    } finally {
      setAddSubmitting(false);
    }
  };

  const handleRecordRepayment = (loan: Loan) => {
    setSelectedLoan(loan);
    setRepayAmount('');
    setRepayDate(format(new Date(), 'yyyy-MM-dd'));
    setRepayNote('');
    setRepayError('');
    setIsRepayOpen(true);
  };

  const handleSaveRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoan) return;

    const amt = parseFloat(repayAmount);
    if (isNaN(amt) || amt <= 0) {
      setRepayError('Please enter an amount greater than 0');
      return;
    }
    if (amt > selectedLoan.balance) {
      setRepayError(`Repayment cannot exceed outstanding balance of ₹${formatINR(selectedLoan.balance)}`);
      return;
    }

    setRepaySubmitting(true);
    setRepayError('');

    try {
      const res = await fetch(`/api/loans/${selectedLoan._id}/repayments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amt,
          date: repayDate,
          note: repayNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save repayment');

      setIsRepayOpen(false);
      fetchLoans();
    } catch (err: unknown) {
      setRepayError(err instanceof Error ? err.message : 'Error recording repayment');
    } finally {
      setRepaySubmitting(false);
    }
  };

  const handleDeleteLoan = async (loan: Loan) => {
    if (confirm(`Are you sure you want to delete the loan to ${loan.friendName} of ₹${formatINR(loan.amount)}? This will delete all repayments.`)) {
      try {
        const res = await fetch(`/api/loans/${loan._id}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to delete');
        }
        fetchLoans();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Error deleting loan');
      }
    }
  };

  // Grouping
  const outstandingLoans = loans.filter((l) => l.status === 'outstanding');
  const partiallyRepaidLoans = loans.filter((l) => l.status === 'partially_repaid');
  const fullyRepaidLoans = loans.filter((l) => l.status === 'fully_repaid');

  const totalOutstanding = loans.reduce((sum, l) => {
    if (l.status !== 'fully_repaid') return sum + l.balance;
    return sum;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Loans</h1>
            <p className="text-slate-400 text-sm mt-1">
              Track money lent to friends, active outstanding balances, and repayments
            </p>
          </div>
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-600 active:scale-[0.98] transition-all text-white font-semibold rounded-2xl cursor-pointer shadow-md shadow-indigo-500/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Record Loan</span>
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-800 flex justify-between items-baseline">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Outstanding Balance</span>
          <span className="text-3xl font-extrabold text-amber-500">₹{formatINR(totalOutstanding)}</span>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl text-center text-red-250 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="bg-slate-900/60 border border-slate-850 rounded-2xl p-6 h-24 animate-pulse"></div>
          ))}
        </div>
      ) : loans.length === 0 ? (
        <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-12 text-center">
          <HandCoins className="w-12 h-12 text-slate-650 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white">No Loans Logged</h3>
          <p className="text-slate-400 text-sm mt-1 max-w-sm mx-auto">
            Log outstanding loans to friends to keep track of returns and schedules.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          
          {/* Outstanding Section */}
          {outstandingLoans.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-extrabold text-red-400 text-sm uppercase tracking-wider flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>Outstanding Loans ({outstandingLoans.length})</span>
              </h2>
              <LoanTable list={outstandingLoans} onRepay={handleRecordRepayment} onDelete={handleDeleteLoan} />
            </div>
          )}

          {/* Partially Repaid Section */}
          {partiallyRepaidLoans.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-extrabold text-amber-500 text-sm uppercase tracking-wider flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>Partially Repaid ({partiallyRepaidLoans.length})</span>
              </h2>
              <LoanTable list={partiallyRepaidLoans} onRepay={handleRecordRepayment} onDelete={handleDeleteLoan} />
            </div>
          )}

          {/* Fully Repaid Section */}
          {fullyRepaidLoans.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-extrabold text-emerald-500 text-sm uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Fully Repaid ({fullyRepaidLoans.length})</span>
              </h2>
              <LoanTable list={fullyRepaidLoans} onRepay={null} onDelete={handleDeleteLoan} />
            </div>
          )}

        </div>
      )}

      {/* Add Loan Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-slate-900 border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-bottom md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <HandCoins className="w-5 h-5 text-indigo-400" />
                <span>Record New Loan</span>
              </h2>
              <button
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-455 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLoan} className="p-6 space-y-5 overflow-y-auto" noValidate>
              {addError && (
                <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl">
                  {addError}
                </div>
              )}

              {/* Friend Name */}
              <div className="space-y-2">
                <label htmlFor="loan-friend" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Friend's Name
                </label>
                <input
                  id="loan-friend"
                  type="text"
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="e.g. Snigdha, Vignesh"
                  required
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-semibold"
                />
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <label htmlFor="loan-amount" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Amount Lent (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-lg font-bold">
                    ₹
                  </span>
                  <input
                    id="loan-amount"
                    type="number"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(e.target.value)}
                    placeholder="0.00"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    className="w-full pl-9 pr-4 py-3 bg-slate-955/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-slate-100 placeholder-slate-650 font-bold transition-all text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Lent */}
                <div className="space-y-2">
                  <label htmlFor="loan-date" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Date Lent
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <input
                      id="loan-date"
                      type="date"
                      value={loanDateLent}
                      onChange={(e) => setLoanDateLent(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                    />
                  </div>
                </div>

                {/* Due Date */}
                <div className="space-y-2">
                  <label htmlFor="loan-due" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Due Date (Optional)
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <input
                      id="loan-due"
                      type="date"
                      value={loanDueDate}
                      onChange={(e) => setLoanDueDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Note */}
              <div className="space-y-2">
                <label htmlFor="loan-note" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Note / Reason
                </label>
                <input
                  id="loan-note"
                  type="text"
                  value={loanNote}
                  onChange={(e) => setLoanNote(e.target.value)}
                  placeholder="e.g. Rent share, Weekend dinner bill"
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-white font-medium rounded-xl transition-all cursor-pointer text-center text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="flex-1 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-500/10 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {addSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Log Loan</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Repayment Modal */}
      {isRepayOpen && selectedLoan && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-slate-900 border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-bottom md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-emerald-400" />
                <span>Repayment from {selectedLoan.friendName}</span>
              </h2>
              <button
                onClick={() => setIsRepayOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-455 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRepayment} className="p-6 space-y-5 overflow-y-auto" noValidate>
              {repayError && (
                <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl">
                  {repayError}
                </div>
              )}

              <div className="text-xs text-slate-400 mb-2">
                Outstanding Balance: <span className="font-mono font-bold text-white">₹{formatINR(selectedLoan.balance)}</span>
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <label htmlFor="repay-amount" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Repayment Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-lg font-bold">
                    ₹
                  </span>
                  <input
                    id="repay-amount"
                    type="number"
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(e.target.value)}
                    placeholder="0.00"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    max={selectedLoan.balance}
                    required
                    autoFocus
                    className="w-full pl-9 pr-4 py-3 bg-slate-955/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-slate-100 placeholder-slate-650 font-bold transition-all text-sm"
                  />
                </div>
              </div>

              {/* Date */}
              <div className="space-y-2">
                <label htmlFor="repay-date" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                  Date Received
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                  <input
                    id="repay-date"
                    type="date"
                    value={repayDate}
                    onChange={(e) => setRepayDate(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Note */}
              <div className="space-y-2">
                <label htmlFor="repay-note" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Note / Comments
                </label>
                <input
                  id="repay-note"
                  type="text"
                  value={repayNote}
                  onChange={(e) => setRepayNote(e.target.value)}
                  placeholder="e.g. Paid back via GPay"
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRepayOpen(false)}
                  className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-white font-medium rounded-xl transition-all cursor-pointer text-center text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={repaySubmitting}
                  className="flex-1 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-all shadow-md shadow-emerald-500/10 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {repaySubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Record Repayment</span>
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

function LoanTable({ 
  list, 
  onRepay, 
  onDelete 
}: { 
  list: Loan[]; 
  onRepay: ((loan: Loan) => void) | null; 
  onDelete: (loan: Loan) => void; 
}) {
  return (
    <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-lg">
      {/* Desktop Table Header */}
      <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-slate-850/40 border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">
        <span className="col-span-3">Friend</span>
        <span className="col-span-2">Date Lent</span>
        <span className="col-span-2">Amount</span>
        <span className="col-span-2">Repaid</span>
        <span className="col-span-1.5">Outstanding</span>
        <span className="col-span-1.5 text-center">Actions</span>
      </div>

      <div className="divide-y divide-slate-850">
        {list.map((loan) => {
          let countdownDays = null;
          if (loan.dueDate) {
            countdownDays = differenceInDays(new Date(loan.dueDate), new Date());
          }

          return (
            <div 
              key={loan._id}
              className="flex flex-col md:grid md:grid-cols-12 md:gap-4 px-5 py-4 md:px-6 md:py-4 items-start md:items-center hover:bg-slate-850/20 transition-colors gap-2"
            >
              {/* Friend Info */}
              <div className="col-span-3 flex items-center gap-3 w-full md:w-auto">
                <span className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 text-indigo-400 font-extrabold text-xs">
                  {loan.friendName.substring(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <span className="font-bold text-white block text-sm truncate">{loan.friendName}</span>
                  {loan.dueDate && (
                    <span className={`text-[10px] font-semibold ${countdownDays !== null && countdownDays < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                      {countdownDays !== null && countdownDays >= 0 ? `Due in ${countdownDays} days` : `Overdue by ${Math.abs(countdownDays || 0)} days`}
                    </span>
                  )}
                </div>

                {/* Mobile Outstanding Balance */}
                <span className="md:hidden ml-auto font-black text-amber-500 text-sm">
                  ₹{formatINR(loan.balance)}
                </span>
              </div>

              {/* Date Lent */}
              <div className="col-span-2 text-xs font-semibold text-slate-400">
                <span>{format(new Date(loan.dateLent), 'MMM d, yyyy')}</span>
              </div>

              {/* Amount */}
              <div className="col-span-2 text-xs font-mono font-semibold text-slate-300 flex items-center gap-1.5 md:block">
                <span className="md:hidden text-[10px] text-slate-550 uppercase tracking-wide">Lent:</span>
                <span>₹{formatINR(loan.amount, false)}</span>
              </div>

              {/* Repaid */}
              <div className="col-span-2 text-xs font-mono font-semibold text-emerald-450 flex items-center gap-1.5 md:block">
                <span className="md:hidden text-[10px] text-slate-550 uppercase tracking-wide">Repaid:</span>
                <span>₹{formatINR(loan.totalRepaid, false)}</span>
              </div>

              {/* Outstanding Balance (Desktop only) */}
              <span className="hidden md:block col-span-1.5 font-bold text-amber-500 font-mono">
                ₹{formatINR(loan.balance)}
              </span>

              {/* Actions */}
              <div className="col-span-1.5 flex items-center gap-1 w-full justify-end md:justify-center border-t border-slate-850/60 md:border-none pt-2 md:pt-0">
                {onRepay && loan.status !== 'fully_repaid' && (
                  <button
                    onClick={() => onRepay(loan)}
                    className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 hover:text-emerald-350 text-[10px] font-bold rounded-lg cursor-pointer transition-all shrink-0"
                  >
                    Repay
                  </button>
                )}
                <button
                  onClick={() => onDelete(loan)}
                  className="p-1.5 hover:bg-slate-850 text-slate-500 hover:text-red-400 rounded-lg cursor-pointer"
                  aria-label="Delete loan record"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
