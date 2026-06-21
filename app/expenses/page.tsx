'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, Edit2, Trash2, Calendar, Receipt, 
  Filter, Tag, CreditCard, ChevronDown, X, Loader2, User 
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { format, subDays, startOfWeek, startOfMonth } from 'date-fns';

interface Category {
  _id: string;
  name: string;
  color: string;
  subcategories: string[];
}

interface Expense {
  _id: string;
  amount: number;
  categoryId: Category;
  subcategory?: string;
  date: string;
  note?: string;
  paymentMethod?: string;
  user: string;
}

const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Bank Transfer'];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState('');

  // Member filters
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const [selectedUser, setSelectedUser] = useState('all');

  // Filters State
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [datePreset, setDatePreset] = useState('month'); // today, week, month, 30days, all
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Modal / Form State
  const [isOpen, setIsOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formAmount, setFormAmount] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formSubcategory, setFormSubcategory] = useState('');
  const [formDate, setFormDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [formNote, setFormNote] = useState('');
  const [formPaymentMethod, setFormPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync date inputs when presets change
  const handlePresetChange = (preset: string) => {
    setDatePreset(preset);
    const today = new Date();
    
    switch (preset) {
      case 'today':
        setStartDate(format(today, 'yyyy-MM-dd'));
        setEndDate(format(today, 'yyyy-MM-dd'));
        break;
      case 'week':
        setStartDate(format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
        setEndDate(format(today, 'yyyy-MM-dd'));
        break;
      case 'month':
        setStartDate(format(startOfMonth(today), 'yyyy-MM-dd'));
        setEndDate(format(today, 'yyyy-MM-dd'));
        break;
      case '30days':
        setStartDate(format(subDays(today, 30), 'yyyy-MM-dd'));
        setEndDate(format(today, 'yyyy-MM-dd'));
        break;
      case 'all':
        setStartDate('');
        setEndDate('');
        break;
    }
  };

  const fetchCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error('Failed to fetch categories');
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      console.error(err);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const fetchActiveUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard?rangeType=last30days');
      if (!res.ok) throw new Error('Failed to fetch dashboard data');
      const data = await res.json();
      if (data.activeUsers) {
        setActiveUsers(data.activeUsers);
      }
    } catch (err) {
      console.error('Failed to load active users:', err);
    }
  }, []);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      let query = `?categoryId=${selectedCategory}`;
      if (startDate) query += `&startDate=${startDate}`;
      if (endDate) query += `&endDate=${endDate}`;
      if (selectedUser !== 'all') query += `&user=${selectedUser}`;

      const res = await fetch(`/api/expenses${query}`);
      if (!res.ok) throw new Error('Failed to fetch expenses');
      const data: Expense[] = await res.json();
      setExpenses(data);

      if (data && Array.isArray(data)) {
        const usersInExpenses = Array.from(new Set(data.map((e) => e.user || 'General')));
        setActiveUsers((prev) => {
          const combined = Array.from(new Set([...prev, ...usersInExpenses]));
          return combined.sort();
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, startDate, endDate, selectedUser]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        fetchCategories();
        fetchActiveUsers();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchCategories, fetchActiveUsers]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        fetchExpenses();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchExpenses]);



  const handleCategorySelectChange = (catId: string) => {
    setFormCategoryId(catId);
    const catObj = categories.find((c) => c._id === catId);
    if (catObj?.subcategories && catObj.subcategories.length > 0) {
      setFormSubcategory(catObj.subcategories[0]);
    } else {
      setFormSubcategory('');
    }
  };

  const openAddModal = () => {
    setEditingExpense(null);
    setFormAmount('');
    const defaultCatId = categories[0]?._id || '';
    setFormCategoryId(defaultCatId);
    
    // Auto-select first subcategory if available
    const catObj = categories.find((c) => c._id === defaultCatId);
    if (catObj?.subcategories && catObj.subcategories.length > 0) {
      setFormSubcategory(catObj.subcategories[0]);
    } else {
      setFormSubcategory('');
    }

    setFormDate(format(new Date(), 'yyyy-MM-dd'));
    setFormNote('');
    setFormPaymentMethod(PAYMENT_METHODS[0]);
    setFormError('');
    setIsOpen(true);
  };

  const openEditModal = (exp: Expense) => {
    setEditingExpense(exp);
    setFormAmount(exp.amount.toString());
    setFormCategoryId(exp.categoryId._id);
    setFormSubcategory(exp.subcategory || '');
    setFormDate(format(new Date(exp.date), 'yyyy-MM-dd'));
    setFormNote(exp.note || '');
    setFormPaymentMethod(exp.paymentMethod || PAYMENT_METHODS[0]);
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
    if (!formCategoryId) {
      setFormError('Please select a category');
      return;
    }
    if (!formDate) {
      setFormError('Please select a date');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const url = editingExpense 
      ? `/api/expenses/${editingExpense._id}` 
      : '/api/expenses';
    const method = editingExpense ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountNum,
          categoryId: formCategoryId,
          subcategory: formSubcategory,
          date: formDate,
          note: formNote.trim(),
          paymentMethod: formPaymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save expense');

      setIsOpen(false);
      fetchExpenses();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (exp: Expense) => {
    if (confirm(`Are you sure you want to delete this expense of ₹${formatINR(exp.amount)}?`)) {
      try {
        const res = await fetch(`/api/expenses/${exp._id}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to delete');
        }
        fetchExpenses();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Error deleting expense');
      }
    }
  };

  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const selectedCatObj = categories.find((c) => c._id === formCategoryId);
  const formCategoryHasSubcategories = selectedCatObj?.subcategories && selectedCatObj.subcategories.length > 0;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Expenses</h1>
            <p className="text-slate-400 text-sm mt-1">
              Log daily purchases and manage your logs
            </p>
          </div>
          <button
            onClick={openAddModal}
            disabled={categoriesLoading || categories.length === 0}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition-all text-white font-semibold rounded-2xl cursor-pointer shadow-md shadow-indigo-500/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-800 flex justify-between items-baseline">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total in Period</span>
          <span className="text-3xl font-extrabold text-white">₹{formatINR(totalAmount)}</span>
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
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
            { id: '30days', label: 'Last 30 Days' },
            { id: 'all', label: 'All Time' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetChange(preset.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                datePreset === preset.id
                  ? 'bg-indigo-500/15 border border-indigo-550 text-indigo-350'
                  : 'bg-slate-950/60 border border-slate-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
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

          {/* Category Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-cat" className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider">
              Category
            </label>
            <div className="relative">
              <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
              <select
                id="filter-cat"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 bg-slate-955/65 border border-slate-850 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500 text-xs appearance-none transition-all cursor-pointer"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
            </div>
          </div>

          {/* Logged By User Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-user" className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider">
              Logged By
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
              <select
                id="filter-user"
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 bg-slate-955/65 border border-slate-850 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500 text-xs appearance-none transition-all cursor-pointer"
              >
                <option value="all">All Members</option>
                {activeUsers.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Expenses List */}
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
      ) : expenses.length === 0 ? (
        <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-12 text-center">
          <Receipt className="w-12 h-12 text-slate-650 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white">No Expenses Found</h3>
          <p className="text-slate-400 text-sm mt-1 max-w-sm mx-auto">
            Try adjusting your filters or add a new expense to get started.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-lg">
          {/* Desktop Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-slate-850/40 border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span className="col-span-3">Category</span>
            <span className="col-span-2">Date</span>
            <span className="col-span-2">Note</span>
            <span className="col-span-2">Logged By</span>
            <span className="col-span-1">Payment</span>
            <span className="col-span-1 text-right">Amount</span>
            <span className="col-span-1 text-center">Actions</span>
          </div>

          <div className="divide-y divide-slate-850">
            {expenses.map((exp) => {
              const catColor = exp.categoryId?.color || '#94a3b8';
              const catName = exp.categoryId?.name || 'Deleted Category';

              return (
                <div 
                  key={exp._id}
                  className="flex flex-col md:grid md:grid-cols-12 md:gap-4 px-5 py-4 md:px-6 md:py-4 items-start md:items-center hover:bg-slate-850/20 transition-colors gap-2.5"
                >
                  {/* Category Badge - Desktop & Mobile */}
                  <div className="col-span-3 flex items-center gap-3.5 w-full md:w-auto">
                    <span 
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-black/10 text-xs font-extrabold text-white font-mono"
                      style={{ backgroundColor: catColor }}
                    >
                      {catName.substring(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-white block text-sm md:text-base truncate">{catName}</span>
                        {exp.subcategory && (
                          <span 
                            className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded-lg whitespace-nowrap"
                          >
                            {exp.subcategory}
                          </span>
                        )}
                        <span className="md:hidden text-[9px] font-semibold text-slate-450 bg-slate-800 border border-slate-700/60 px-1.5 py-0.2 rounded-md whitespace-nowrap">
                          {exp.user || 'General'}
                        </span>
                      </div>
                      {/* Mobile note preview */}
                      {exp.note && (
                        <p className="md:hidden text-xs text-slate-450 truncate mt-0.5 max-w-[220px]">
                          {exp.note}
                        </p>
                      )}
                    </div>

                    {/* Amount - Mobile only aligned right */}
                    <span className="md:hidden ml-auto font-black text-white text-base">
                      ₹{formatINR(exp.amount)}
                    </span>
                  </div>

                  {/* Date */}
                  <div className="col-span-2 text-xs font-semibold text-slate-400 flex items-center gap-1.5 md:block">
                    <Calendar className="w-3.5 h-3.5 text-slate-550 md:hidden" />
                    <span>{format(new Date(exp.date), 'MMM d, yyyy')}</span>
                  </div>

                  {/* Note - Desktop only */}
                  <div className="hidden md:block col-span-2 text-sm text-slate-300 truncate">
                    {exp.note || <span className="text-slate-650 font-mono italic">no note</span>}
                  </div>

                  {/* Logged By Member Badge - Desktop & Mobile */}
                  <div className="col-span-2 text-xs text-slate-400 flex items-center gap-1.5 md:block">
                    <span className="md:hidden text-slate-550 text-[10px] uppercase font-bold tracking-wider mr-1.5">Member:</span>
                    <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                      {exp.user || 'General'}
                    </span>
                  </div>

                  {/* Payment Method */}
                  <div className="col-span-1 text-xs text-slate-400 flex items-center gap-1.5 md:block">
                    <CreditCard className="w-3.5 h-3.5 text-slate-550 md:hidden" />
                    <span className="bg-slate-955/70 border border-slate-850 px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase tracking-wider">
                      {exp.paymentMethod || 'UPI'}
                    </span>
                  </div>

                  {/* Amount - Desktop only */}
                  <span className="hidden md:block col-span-1 font-bold text-white text-right font-mono">
                    ₹{formatINR(exp.amount)}
                  </span>

                  {/* Actions */}
                  <div className="col-span-1 flex items-center gap-1 w-full justify-end md:justify-center border-t border-slate-850/60 md:border-none pt-2.5 md:pt-0">
                    <button
                      onClick={() => openEditModal(exp)}
                      className="p-2 hover:bg-slate-850 text-slate-450 hover:text-indigo-400 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs md:text-sm font-semibold"
                      aria-label={`Edit expense`}
                    >
                      <Edit2 className="w-4 h-4" />
                      <span className="md:hidden">Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(exp)}
                      className="p-2 hover:bg-slate-850 text-slate-450 hover:text-red-400 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs md:text-sm font-semibold"
                      aria-label={`Delete expense`}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="md:hidden">Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Add Button for Mobile Quick entry */}
      <button
        onClick={openAddModal}
        disabled={categoriesLoading || categories.length === 0}
        className="md:hidden fixed bottom-20 right-6 w-14 h-14 bg-gradient-to-tr from-indigo-500 to-violet-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/35 hover:scale-110 active:scale-95 transition-all z-40 cursor-pointer disabled:opacity-50"
        aria-label="Add Expense"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Add/Edit Modal (Bottom Sheet style on mobile, centered on desktop) */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-slate-900 border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in slide-in-from-bottom md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-400" />
                {editingExpense ? 'Edit Expense Record' : 'Log New Expense'}
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-450 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto" noValidate>
              {formError && (
                <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl flex items-start gap-2 shadow-inner">
                  <span>❌</span>
                  <span className="font-medium">{formError}</span>
                </div>
              )}

              {/* Amount input - Large and prominent */}
              <div className="space-y-2">
                <label htmlFor="exp-amount" className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">
                  Amount Spent (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 text-xl font-bold">
                    ₹
                  </span>
                  <input
                    id="exp-amount"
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
                {/* Category Select */}
                <div className="space-y-2">
                  <label htmlFor="exp-category" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Category
                  </label>
                  <div className="relative">
                    <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <select
                      id="exp-category"
                      value={formCategoryId}
                      onChange={(e) => handleCategorySelectChange(e.target.value)}
                      required
                      className="w-full pl-10 pr-9 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 appearance-none transition-all cursor-pointer text-sm"
                    >
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
                  </div>
                </div>

                {/* Subcategory select (conditional on parent category having them) */}
                <div className="space-y-2">
                  <label htmlFor="exp-subcategory" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Subcategory
                  </label>
                  <div className="relative">
                    <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <select
                      id="exp-subcategory"
                      value={formSubcategory}
                      onChange={(e) => setFormSubcategory(e.target.value)}
                      disabled={!formCategoryHasSubcategories}
                      className="w-full pl-10 pr-9 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 appearance-none transition-all cursor-pointer text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {!formCategoryHasSubcategories ? (
                        <option value="">No Subcategories</option>
                      ) : (
                        <>
                          <option value="">None / Other</option>
                          {selectedCatObj?.subcategories.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Date & Payment Method */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Picker */}
                <div className="space-y-2">
                  <label htmlFor="exp-date" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <input
                      id="exp-date"
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                    />
                  </div>
                </div>

                {/* Payment Method Option dropdown */}
                <div className="space-y-2">
                  <label htmlFor="exp-payment" className="block text-xs font-semibold text-slate-455 uppercase tracking-wider">
                    Payment Method
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550" />
                    <select
                      id="exp-payment"
                      value={formPaymentMethod}
                      onChange={(e) => setFormPaymentMethod(e.target.value)}
                      required
                      className="w-full pl-10 pr-9 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 appearance-none transition-all cursor-pointer text-sm"
                    >
                      {PAYMENT_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-550 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Optional Note */}
              <div className="space-y-2">
                <label htmlFor="exp-note" className="block text-xs font-semibold text-slate-450 uppercase tracking-wider">
                  Note / Comments (Optional)
                </label>
                <input
                  id="exp-note"
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="e.g. Weekly organic vegetables"
                  className="w-full px-4 py-3 bg-slate-955/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              {/* Submit / Action buttons */}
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
                  className="flex-1 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 active:scale-[0.98] text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-500/10 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>{editingExpense ? 'Save Changes' : 'Log Expense'}</span>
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
