'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, FolderPlus, IndianRupee, X, Check, Paintbrush, Loader2 } from 'lucide-react';
import { formatINR } from '@/lib/utils';

interface Category {
  _id: string;
  name: string;
  color: string;
  monthlyBudget: number;
  subcategories: string[];
  spent: number;
}

const COLOR_PRESETS = [
  '#22c55e', // Green
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#06b6d4', // Cyan
  '#14b8a6', // Teal
  '#6b7280', // Gray
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal state
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLOR_PRESETS[2]); // Default Indigo
  const [budget, setBudget] = useState('200');
  const [subcategoriesList, setSubcategoriesList] = useState<string[]>([]);
  const [newSubcategoryText, setNewSubcategoryText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error('Failed to fetch categories');
      const data = await res.json();
      setCategories(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        fetchCategories();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchCategories]);

  const openAddModal = () => {
    setEditingCategory(null);
    setName('');
    setColor(COLOR_PRESETS[Math.floor(Math.random() * COLOR_PRESETS.length)]);
    setBudget('');
    setSubcategoriesList([]);
    setNewSubcategoryText('');
    setError('');
    setIsOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setColor(cat.color);
    setBudget(cat.monthlyBudget.toString());
    setSubcategoriesList(cat.subcategories || []);
    setNewSubcategoryText('');
    setError('');
    setIsOpen(true);
  };

  const addSubcategoryTag = () => {
    const trimmed = newSubcategoryText.trim();
    if (trimmed && !subcategoriesList.includes(trimmed)) {
      setSubcategoriesList([...subcategoriesList, trimmed]);
      setNewSubcategoryText('');
    }
  };

  const removeSubcategoryTag = (index: number) => {
    setSubcategoriesList(subcategoriesList.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required');
      return;
    }
    if (!color) {
      setError('Color is required');
      return;
    }
    const numBudget = parseFloat(budget);
    if (isNaN(numBudget) || numBudget < 0) {
      setError('Budget must be a valid number >= 0');
      return;
    }

    setSubmitting(true);
    setError('');

    const url = editingCategory 
      ? `/api/categories/${editingCategory._id}` 
      : '/api/categories';
    const method = editingCategory ? 'PUT' : 'POST';

    const finalSubcategories = [...subcategoriesList];
    const trimmedNewSub = newSubcategoryText.trim();
    if (trimmedNewSub && !finalSubcategories.includes(trimmedNewSub)) {
      finalSubcategories.push(trimmedNewSub);
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          color,
          monthlyBudget: numBudget,
          subcategories: finalSubcategories,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save category');

      setIsOpen(false);
      fetchCategories();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (
      confirm(
        `WARNING: Deleting the "${cat.name}" category will also PERMANENTLY delete all expenses and subcategories associated with it. This cannot be undone. Are you sure you want to proceed?`
      )
    ) {
      try {
        const res = await fetch(`/api/categories/${cat._id}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to delete');
        }
        fetchCategories();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Error deleting category');
      }
    }
  };

  // Calculations
  const totalBudget = categories.reduce((sum, cat) => sum + cat.monthlyBudget, 0);
  const totalSpent = categories.reduce((sum, cat) => sum + cat.spent, 0);

  return (
    <div className="space-y-6">
      {/* Top Header Card with Stats */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Monthly Budgets</h1>
            <p className="text-slate-400 text-sm mt-1">
              Configure and track targets per expense category
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-600 active:scale-[0.98] transition-all text-white font-semibold rounded-2xl cursor-pointer shadow-md shadow-indigo-500/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-8 pt-6 border-t border-slate-800">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Budget</span>
            <span className="text-2xl font-bold text-white mt-1 block">₹{formatINR(totalBudget)}</span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Spent</span>
            <span className="text-2xl font-bold text-indigo-450 mt-1 block">₹{formatINR(totalSpent)}</span>
          </div>
          <div className="col-span-2 md:col-span-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Remaining Balance</span>
            <span className={`text-2xl font-bold mt-1 block ${totalBudget - totalSpent >= 0 ? 'text-emerald-450' : 'text-red-450'}`}>
              ₹{formatINR(totalBudget - totalSpent)}
            </span>
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-slate-900/60 border border-slate-850 rounded-2xl p-6 h-44 animate-pulse space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-6 w-1/3 bg-slate-800 rounded-md"></div>
                <div className="h-6 w-16 bg-slate-800 rounded-md"></div>
              </div>
              <div className="h-3 w-full bg-slate-800 rounded-full"></div>
              <div className="h-4 w-1/2 bg-slate-800 rounded-md"></div>
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-12 text-center">
          <FolderPlus className="w-12 h-12 text-slate-650 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white">No Categories Found</h3>
          <p className="text-slate-400 text-sm mt-1 max-w-md mx-auto">
            Get started by creating categories to organize your expenses, set budgets, and start tracking limits.
          </p>
          <button
            onClick={openAddModal}
            className="mt-6 px-6 py-3 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-semibold rounded-2xl transition-all cursor-pointer inline-flex items-center gap-2 border border-slate-700 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Category</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => {
            const hasBudget = cat.monthlyBudget > 0;
            const progress = hasBudget ? (cat.spent / cat.monthlyBudget) * 100 : 0;
            const progressClamped = Math.min(progress, 100);
            const isOverBudget = cat.spent > cat.monthlyBudget && hasBudget;

            return (
              <div
                key={cat._id}
                className="bg-slate-900 border border-slate-850 hover:border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between group transition-all"
              >
                <div>
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full block border border-black/10 shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <h3 className="font-bold text-white text-base truncate max-w-[180px] md:max-w-[200px]">
                        {cat.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 opacity-80 md:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 hover:bg-slate-800 text-slate-440 hover:text-indigo-400 rounded-lg transition-colors cursor-pointer"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat)}
                        className="p-1.5 hover:bg-slate-800 text-slate-440 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Subcategories tags display */}
                  {cat.subcategories && cat.subcategories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {cat.subcategories.map((sub) => (
                        <span 
                          key={sub} 
                          className="text-[10px] font-semibold bg-slate-950 border border-slate-850 px-2 py-0.5 rounded-lg text-slate-400"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-2">
                  <div className="flex justify-between items-baseline text-xs text-slate-400">
                    <span>
                      Spent: <strong className="text-slate-200">₹{formatINR(cat.spent)}</strong>
                    </span>
                    <span>
                      Budget: {hasBudget ? `₹${formatINR(cat.monthlyBudget)}` : 'No Budget'}
                    </span>
                  </div>

                  {/* Progress bar */}
                  {hasBudget ? (
                    <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${progressClamped}%`,
                          backgroundColor: isOverBudget ? '#ef4444' : cat.color,
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden flex items-center justify-center">
                      <div className="h-0.5 w-full bg-slate-850" />
                    </div>
                  )}

                  {hasBudget && (
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                      <span style={{ color: isOverBudget ? '#ef4444' : '#64748b' }}>
                        {progress.toFixed(0)}% Used
                      </span>
                      {isOverBudget ? (
                        <span className="text-red-500">Over Budget by ₹{formatINR(cat.spent - cat.monthlyBudget)}</span>
                      ) : (
                        <span className="text-slate-550">₹{formatINR(cat.monthlyBudget - cat.spent)} Left</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-850/50 border-b border-slate-800 flex justify-between items-center">
              <h2 className="text-lg font-bold text-white">
                {editingCategory ? 'Edit Category' : 'Create New Category'}
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-850 text-slate-450 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5" noValidate>
              {error && (
                <div className="p-3 bg-red-950/40 border border-red-800/60 text-red-200 text-sm rounded-xl flex items-start gap-2 shadow-inner">
                  <span>❌</span>
                  <span className="font-medium">{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Category Name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Groceries"
                  required
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="cat-budget" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Monthly Budget (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-550">
                    <IndianRupee className="w-4 h-4" />
                  </span>
                  <input
                    id="cat-budget"
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="0.00"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    required
                    className="w-full pl-9 pr-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Subcategories Editor */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Subcategories
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubcategoryText}
                    onChange={(e) => setNewSubcategoryText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSubcategoryTag();
                      }
                    }}
                    placeholder="e.g. Milk, WiFi, Gas"
                    className="flex-1 px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 text-xs transition-all"
                  />
                  <button
                    type="button"
                    onClick={addSubcategoryTag}
                    className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-200 hover:text-white font-semibold rounded-xl text-xs transition-all cursor-pointer border border-slate-805"
                  >
                    Add
                  </button>
                </div>
                
                {/* Active Subcategory tags */}
                {subcategoriesList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-955/60 border border-slate-850 rounded-xl max-h-28 overflow-y-auto">
                    {subcategoriesList.map((sub, idx) => (
                      <span 
                        key={sub} 
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-slate-950 border border-slate-800 pl-2.5 pr-1 py-1 rounded-lg text-slate-350"
                      >
                        <span>{sub}</span>
                        <button
                          type="button"
                          onClick={() => removeSubcategoryTag(idx)}
                          className="p-0.5 text-slate-500 hover:text-red-400 cursor-pointer rounded transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Category Accent Color
                </label>
                
                {/* Preset circles */}
                <div className="flex flex-wrap gap-2.5">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setColor(p)}
                      className="w-8 h-8 rounded-full border-2 transition-transform cursor-pointer hover:scale-110 active:scale-95 flex items-center justify-center"
                      style={{
                        backgroundColor: p,
                        borderColor: color === p ? '#ffffff' : 'transparent',
                      }}
                      aria-label={`Select color ${p}`}
                    >
                      {color === p && <Check className="w-4 h-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />}
                    </button>
                  ))}
                  
                  {/* Custom color input wrapper */}
                  <div className="relative w-8 h-8 rounded-full overflow-hidden border border-slate-700 hover:scale-105 active:scale-95">
                    <Paintbrush className="absolute inset-0 m-auto w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                      aria-label="Custom color picker"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-3 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-white font-medium rounded-xl transition-all cursor-pointer text-center text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 active:scale-[0.98] text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-500/10 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Save Category</span>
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
