'use client';

import React, { useState, useEffect, useCallback, startTransition } from 'react';
import { 
  Plus, Edit2, Trash2, Calendar, Receipt, 
  Filter, Landmark, ChevronDown, X, Loader2, DollarSign
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { format, startOfMonth } from 'date-fns';

interface Income {
  _id: string;
  amount: number;
  source: string;
  date: string;
  note?: string;
  isRecurring: boolean;
  recurrenceFrequency?: string;
  createdBy?: {
    username: string;
    displayName: string;
  };
}

const SOURCES = ['Salary', 'Freelance', 'Gift', 'Investment', 'Refund', 'Other'];
const FREQUENCIES = ['weekly', 'monthly'];

export default function IncomePage() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters State
  const [selectedSource, setSelectedSource] = useState('all');
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [datePreset, setDatePreset] = useState('month'); // month, all, custom

  // Modal / Form State
  const [isOpen, setIsOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [formAmount, setFormAmount] = useState('');
  const [formSource, setFormSource] = useState(SOURCES[0]);
  const [formDate, setFormDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [formNote, setFormNote] = useState('');
  const [formIsRecurring, setFormIsRecurring] = useState(false);
  const [formRecurrenceFrequency, setFormRecurrenceFrequency] = useState(FREQUENCIES[1]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePresetChange = (preset: string) => {
    setDatePreset(preset);
    const today = new Date();
    
    if (preset === 'month') {
      setStartDate(format(startOfMonth(today), 'yyyy-MM-dd'));
      setEndDate(format(today, 'yyyy-MM-dd'));
    } else if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const fetchIncome = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      let query = `?source=${selectedSource}`;
      if (startDate) query += `&startDate=${startDate}`;
      if (endDate) query += `&endDate=${endDate}`;

      const res = await fetch(`/api/income${query}`);
      if (!res.ok) throw new Error('Failed to load income records');
      const data = await res.json();
      setIncomes(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [selectedSource, startDate, endDate]);

  useEffect(() => {
    fetchIncome();
  }, [fetchIncome]);

  const openAddModal = () => {
    setEditingIncome(null);
    setFormAmount('');
    setFormSource(SOURCES[0]);
    setFormDate(format(new Date(), 'yyyy-MM-dd'));
    setFormNote('');
    setFormIsRecurring(false);
    setFormRecurrenceFrequency(FREQUENCIES[1]);
    setFormError('');
    setIsOpen(true);
  };

  const openEditModal = (inc: Income) => {
    setEditingIncome(inc);
    setFormAmount(inc.amount.toString());
    setFormSource(inc.source);
    setFormDate(format(new Date(inc.date), 'yyyy-MM-dd'));
    setFormNote(inc.note || '');
    setFormIsRecurring(inc.isRecurring);
    setFormRecurrenceFrequency(inc.recurrenceFrequency || FREQUENCIES[1]);
    setFormError('');
    setIsOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(formAmount);
    
    if (isNaN(amountNum) || amountNum <= 0) {
      setFormError('Please enter a valid amount greater than 0');
      return;
    }
    if (!formSource) {
      setFormError('Please select a source');
      return;
    }
    if (!formDate) {
      setFormError('Please select a date');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const url = editingIncome 
      ? `/api/income/${editingIncome._id}` 
      : '/api/income';
    const method = editingIncome ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountNum,
          source: formSource,
          date: formDate,
          note: formNote.trim(),
          isRecurring: formIsRecurring,
          recurrenceFrequency: formIsRecurring ? formRecurrenceFrequency : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save income record');

      setIsOpen(false);
      fetchIncome();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (inc: Income) => {
    if (confirm(`Are you sure you want to delete this income entry of ₹${formatINR(inc.amount)}?`)) {
      try {
        const res = await fetch(`/api/income/${inc._id}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to delete');
        }
        fetchIncome();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Error deleting income entry');
      }
    }
  };

  const totalIncome = incomes.reduce((sum, inc) => sum + inc.amount, 0);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Income</h1>
            <p className="text-slate-400 text-sm mt-1">
              Track salaries, freelance earnings, gifts, and monthly returns
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-600 active:scale-[0.98] transition-all text-white font-semibold rounded-2xl cursor-pointer shadow-md shadow-indigo-500/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Income</span>
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-800 flex justify-between items-baseline">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Income in Period</span>
          <span className="text-3xl font-extrabold text-emerald-400">₹{formatINR(totalIncome)}</span>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl text-center text-red-250 text-sm">
          {error}
        </div>
      )}

      {/* Filters Area */}
      <div className="bg-slate-900 border border-slate-850 rounded-2xl p-4 md:p-5 shadow-lg space-y-4">
        <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm uppercase tracking-wide mb-1">
          <Filter className="w-4 h-4" />
          <span>Filters</span>
        </div>

        {/* Date presets tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'month', label: 'This Month' },
            { id: 'all', label: 'All Time' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetChange(preset.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                datePreset === preset.id
                  ? 'bg-indigo-500/15 border border-indigo-550 text-indigo-350'
                  : 'bg-slate-955/60 border border-slate-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
          {/* Custom Date Filters */}
          {datePreset !== 'all' && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="start-date" className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider">
                  From Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                  <input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setDatePreset('custom');
                      setStartDate(e.target.value);
                    }}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-955/65 border border-slate-850 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500 text-xs transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="end-date" className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider">
                  To Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                  <input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setDatePreset('custom');
                      setEndDate(e.target.value);
                    }}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-955/65 border border-slate-850 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500 text-xs transition-all"
                  />
                </div>
              </div>
            </>
          )}

          {/* Source Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-source" className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider">
              Source
            </label>
            <div className="relative">
              <Landmark className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
              <select
                id="filter-source"
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 bg-slate-955/65 border border-slate-850 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500 text-xs appearance-none transition-all cursor-pointer"
              >
                <option value="all">All Sources</option>
                {SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Income Records List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 h-16 animate-pulse flex justify-between items-center">
              <div className="flex items-center gap-3 w-2/3">
                <div className="w-10 h-10 bg-slate-800 rounded-xl shrink-0"></div>
                <div className="space-y-2 w-full">
                  <div className="h-4 w-1/3 bg-slate-800 rounded"></div>
                  <div className="h-3 w-1/2 bg-slate-800 rounded"></div>
                </div>
              </div>
              <div className="h-5 w-16 bg-slate-800 rounded"></div>
            </div>
          ))}
        </div>
      ) : incomes.length === 0 ? (
        <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-12 text-center">
          <Landmark className="w-12 h-12 text-slate-650 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white">No Income Records</h3>
          <p className="text-slate-400 text-sm mt-1 max-w-sm mx-auto">
            Log your income additions to track your savings potential.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-lg">
          {/* Desktop Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-slate-850/40 border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span className="col-span-3">Source</span>
            <span className="col-span-2">Date</span>
            <span className="col-span-3">Note</span>
            <span className="col-span-1.5">Type</span>
            <span className="col-span-1.5 text-right">Amount</span>
            <span className="col-span-1 text-center">Actions</span>
          </div>

          <div className="divide-y divide-slate-850">
            {incomes.map((inc) => (
              <div 
                key={inc._id}
                className="flex flex-col md:grid md:grid-cols-12 md:gap-4 px-5 py-4 md:px-6 md:py-4 items-start md:items-center hover:bg-slate-850/20 transition-colors gap-2.5"
              >
                {/* Source column */}
                <div className="col-span-3 flex items-center gap-3.5 w-full md:w-auto">
                  <span className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 text-emerald-400 font-bold text-sm">
                    {inc.source.substring(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-white block text-sm md:text-base truncate">{inc.source}</span>
                    {inc.createdBy && (
                      <span className="md:hidden text-[9px] font-semibold text-slate-450 bg-slate-800 border border-slate-700/60 px-1.5 py-0.2 rounded mt-0.5 inline-block">
                        By {inc.createdBy.displayName}
                      </span>
                    )}
                  </div>

                  {/* Mobile Amount */}
                  <span className="md:hidden ml-auto font-black text-emerald-400 text-base">
                    +₹{formatINR(inc.amount)}
                  </span>
                </div>

                {/* Date */}
                <div className="col-span-2 text-xs font-semibold text-slate-400 flex items-center gap-1.5 md:block">
                  <Calendar className="w-3.5 h-3.5 text-slate-550 md:hidden" />
                  <span>{format(new Date(inc.date), 'MMM d, yyyy')}</span>
                </div>

                {/* Note */}
                <div className="hidden md:block col-span-3 text-sm text-slate-350 truncate">
                  {inc.note || <span className="text-slate-650 italic">no note</span>}
                </div>

                {/* Type (Recurring badge) */}
                <div className="col-span-1.5 text-xs text-slate-450 flex items-center gap-1.5 md:block">
                  {inc.isRecurring ? (
                    <span className="bg-emerald-500/15 border border-emerald-500/20 text-emerald-450 px-2 py-0.5 rounded-md font-bold text-[9px] uppercase tracking-wider">
                      {inc.recurrenceFrequency || 'monthly'}
                    </span>
                  ) : (
                    <span className="bg-slate-955 border border-slate-850 px-2 py-0.5 rounded-md font-semibold text-[9px] uppercase tracking-wider text-slate-400">
                      one-time
                    </span>
                  )}
                </div>

                {/* Amount (Desktop) */}
                <span className="hidden md:block col-span-1.5 font-bold text-emerald-400 text-right font-mono">
                  +₹{formatINR(inc.amount)}
                </span>

                {/* Actions */}
                <div className="col-span-1 flex items-center gap-1 w-full justify-end md:justify-center border-t border-slate-850/60 md:border-none pt-2.5 md:pt-0">
                  <button
                    onClick={() => openEditModal(inc)}
                    className="p-2 hover:bg-slate-850 text-slate-450 hover:text-indigo-400 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span className="md:hidden">Edit</span>
                  </button>
                  <button
                    onClick={() => handleDelete(inc)}
                    className="p-2 hover:bg-slate-850 text-slate-450 hover:text-red-400 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="md:hidden">Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-slate-900 border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in slide-in-from-bottom md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Landmark className="w-5 h-5 text-indigo-400" />
                {editingIncome ? 'Edit Income Record' : 'Record New Income'}
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-455 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto" noValidate>
              {formError && (
                <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl">
                  {formError}
                </div>
              )}

              {/* Amount */}
              <div className="space-y-2">
                <label htmlFor="inc-amount" className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">
                  Amount Received (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-xl font-bold">
                    ₹
                  </span>
                  <input
                    id="inc-amount"
                    type="number"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    placeholder="0.00"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    autoFocus
                    className="w-full pl-9 pr-4 py-4 bg-slate-955/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-slate-100 placeholder-slate-650 font-bold text-xl transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Source Select */}
                <div className="space-y-2">
                  <label htmlFor="inc-source" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Source
                  </label>
                  <div className="relative">
                    <Landmark className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <select
                      id="inc-source"
                      value={formSource}
                      onChange={(e) => setFormSource(e.target.value)}
                      required
                      className="w-full pl-10 pr-9 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-indigo-500 appearance-none transition-all cursor-pointer text-sm"
                    >
                      {SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
                  </div>
                </div>

                {/* Date Picker */}
                <div className="space-y-2">
                  <label htmlFor="inc-date" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Date Received
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <input
                      id="inc-date"
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Recurring Switch */}
              <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <label htmlFor="inc-recurring" className="text-sm font-bold text-white block">Recurring Income</label>
                    <span className="text-[11px] text-slate-450 block">This income rolls over automatically</span>
                  </div>
                  <input
                    id="inc-recurring"
                    type="checkbox"
                    checked={formIsRecurring}
                    onChange={(e) => setFormIsRecurring(e.target.checked)}
                    className="w-4 h-4 text-indigo-550 bg-slate-950 border-slate-850 rounded cursor-pointer"
                  />
                </div>

                {formIsRecurring && (
                  <div className="pt-2 flex items-center gap-3 animate-in slide-in-from-top-2 duration-150">
                    <span className="text-xs text-slate-400 font-semibold shrink-0">Repeats:</span>
                    <div className="relative flex-1">
                      <select
                        value={formRecurrenceFrequency}
                        onChange={(e) => setFormRecurrenceFrequency(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-955 border border-slate-800 rounded-xl text-slate-100 text-xs cursor-pointer appearance-none focus:outline-none"
                      >
                        {FREQUENCIES.map((freq) => (
                          <option key={freq} value={freq}>
                            {freq}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Note */}
              <div className="space-y-2">
                <label htmlFor="inc-note" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Note / Description (Optional)
                </label>
                <input
                  id="inc-note"
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="e.g. Monthly salary payout"
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-white font-medium rounded-xl transition-all cursor-pointer text-center text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-500/10 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>{editingIncome ? 'Save Changes' : 'Log Income'}</span>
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
