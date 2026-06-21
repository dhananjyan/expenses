'use client';

import React, { useEffect, useState, startTransition, useCallback } from 'react';
import Link from 'next/link';
import { 
  TrendingUp, TrendingDown, ArrowRight, 
  AlertTriangle, Receipt, Tags, Loader2, Info, User,
  PiggyBank, HandCoins, Wallet, Shield
} from 'lucide-react';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, 
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  BarChart, Bar
} from 'recharts';
import { formatINR } from '@/lib/utils';
import { format, subDays } from 'date-fns';

interface CategoryData {
  id: string;
  name: string;
  color: string;
  amount: number;
}

interface DailyTrendData {
  dateLabel: string;
  dateFull: string;
  amount: number;
}

interface BudgetProgressData {
  id: string;
  name: string;
  color: string;
  monthlyBudget: number;
  spent: number;
}

interface RecentExpense {
  _id: string;
  amount: number;
  categoryId: {
    _id: string;
    name: string;
    color: string;
  };
  subcategory?: string;
  date: string;
  note?: string;
  paymentMethod?: string;
  user: string;
}

interface DashboardData {
  totalSpent: number;
  prevSpent: number;
  totalPeriodBudget: number;
  remainingBudget: number;
  avgDailySpend: number;
  topCategory: { name: string; amount: number; color: string } | null;
  categoryBreakdown: CategoryData[];
  dailyTrend: DailyTrendData[];
  budgetProgress: BudgetProgressData[];
  recentExpenses: RecentExpense[];
  daysCount: number;
  startDate: string;
  endDate: string;
  memberBreakdown: { username: string; amount: number }[];
  activeUsers: string[];
  totalIncome?: number;
  totalSavings?: number;
  totalOutstandingLoans?: number;
}

interface SubcategoryData {
  name: string;
  amount: number;
}

export default function Dashboard() {
  // Filters State
  const [rangeType, setRangeType] = useState<'today' | 'last7days' | 'last30days' | 'custom'>('last30days');
  const [customStart, setCustomStart] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [userFilter, setUserFilter] = useState<string>('all');

  // Session State
  const [session, setSession] = useState<any>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  // Main Dashboard Data State
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Subcategory Drill-down State (Lazily fetched)
  const [selectedCategory, setSelectedCategory] = useState<{ id: string; name: string; color: string } | null>(null);
  const [subcategories, setSubcategories] = useState<SubcategoryData[]>([]);
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(false);

  const fetchSession = async () => {
    try {
      setSessionLoading(true);
      const res = await fetch('/api/auth');
      if (res.ok) {
        const json = await res.json();
        setSession(json.user);
      }
    } catch (err) {
      console.error('Failed to load session:', err);
    } finally {
      setSessionLoading(false);
    }
  };

  const fetchSubcategories = useCallback(async (categoryId: string, start: string, end: string, userVal: string) => {
    try {
      setSubcategoriesLoading(true);
      const res = await fetch(
        `/api/dashboard/subcategories?categoryId=${categoryId}&startDate=${start}&endDate=${end}&user=${userVal}`
      );
      if (!res.ok) throw new Error('Failed to load subcategories');
      const json = await res.json();
      setSubcategories(json);
    } catch (err) {
      console.error(err);
    } finally {
      setSubcategoriesLoading(false);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      let query = `?rangeType=${rangeType}&user=${userFilter}`;
      if (rangeType === 'custom') {
        query += `&startDate=${customStart}&endDate=${customEnd}`;
      }

      const res = await fetch(`/api/dashboard${query}`);
      if (!res.ok) throw new Error('Failed to load dashboard statistics');
      const json: DashboardData = await res.json();
      
      setData(json);

      // On initial load, default subcategory drill-down chart to the top spending category
      if (json.topCategory && json.categoryBreakdown && json.categoryBreakdown.length > 0) {
        const topCat = json.categoryBreakdown[0]; // first item in sorted breakdown
        setSelectedCategory({
          id: topCat.id,
          name: topCat.name,
          color: topCat.color
        });
        fetchSubcategories(topCat.id, json.startDate, json.endDate, userFilter);
      } else {
        setSelectedCategory(null);
        setSubcategories([]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error occurred while loading dashboard');
    } finally {
      setLoading(false);
    }
  }, [rangeType, customStart, customEnd, userFilter, fetchSubcategories]);

  useEffect(() => {
    fetchSession();
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        fetchDashboardData();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [rangeType, customStart, customEnd, userFilter, fetchDashboardData]);

  const handleCategoryClick = (clickedItem: CategoryData) => {
    if (!data) return;
    
    // Set selection
    setSelectedCategory({
      id: clickedItem.id,
      name: clickedItem.name,
      color: clickedItem.color
    });

    // Lazy load subcategories for the clicked category
    fetchSubcategories(clickedItem.id, data.startDate, data.endDate, userFilter);
  };

  const handleCustomDateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDashboardData();
  };

  const isAdmin = session?.role === 'admin';
  const hasExpenses = isAdmin || session?.permissions?.expenses?.view === true;
  const hasCategories = isAdmin || session?.permissions?.categories?.view === true;
  const hasIncome = isAdmin || session?.permissions?.income?.view === true;
  const hasSavings = isAdmin || session?.permissions?.savings?.view === true;
  const hasLoans = isAdmin || session?.permissions?.loans?.view === true;

  if ((loading || sessionLoading) && !data) {
    return (
      <div className="space-y-6">
        {/* Filter skeleton */}
        <div className="h-12 bg-slate-900 border border-slate-850 rounded-2xl w-full animate-pulse"></div>
        {/* Cards skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 h-28 animate-pulse space-y-3">
              <div className="h-4 w-1/3 bg-slate-800 rounded"></div>
              <div className="h-8 w-2/3 bg-slate-800 rounded"></div>
            </div>
          ))}
        </div>
        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-5 bg-slate-900 border border-slate-850 rounded-2xl p-6 h-[450px]"></div>
          <div className="lg:col-span-7 bg-slate-900 border border-slate-850 rounded-2xl p-6 h-[450px]"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-950/20 border border-red-900/40 rounded-3xl p-8 text-center text-red-200">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold">Failed to load Dashboard</h3>
        <p className="text-slate-400 text-sm mt-1 mb-6">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="px-5 py-2.5 bg-red-900/40 border border-red-800 hover:bg-red-900/60 transition-colors rounded-xl font-semibold text-sm cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Delta calculation vs previous period
  const prevSpent = data.prevSpent || 0;
  const totalSpent = data.totalSpent || 0;
  const deltaValue = prevSpent > 0 ? ((totalSpent - prevSpent) / prevSpent) * 100 : 0;
  const hasDelta = prevSpent > 0;

  const rangeLabelMap = {
    today: 'day',
    last7days: '7 days',
    last30days: '30 days',
    custom: 'period'
  };
  const vsLabel = rangeLabelMap[rangeType] || 'period';

  const totalIncome = data.totalIncome || 0;
  const netEarnings = totalIncome - totalSpent;

  // Bottom row grid reflow calculations
  const showBudget = hasExpenses && hasCategories;
  const showMember = hasExpenses;
  const showRecent = hasExpenses;
  const activeBottomLists = [showBudget, showMember, showRecent].filter(Boolean).length;
  const bottomColSpanClass = activeBottomLists === 3 
    ? 'lg:col-span-4' 
    : activeBottomLists === 2 
      ? 'lg:col-span-6' 
      : 'lg:col-span-12';

  // Count active summary cards to set grid columns
  const activeCards = [
    hasExpenses,
    hasExpenses && hasCategories,
    hasExpenses,
    hasExpenses && hasCategories,
    hasIncome,
    hasSavings,
    hasLoans
  ].filter(Boolean).length;

  const gridColsClass = activeCards >= 4
    ? 'grid-cols-2 lg:grid-cols-4'
    : activeCards === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : activeCards === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-1';

  return (
    <div className="space-y-6">
      {/* 1. Header & Time Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">Daily Spendings</h1>
          <p className="text-slate-400 text-sm mt-1">
            Financial analytics and budget tracking for your home
          </p>
        </div>

        {/* Tab row navigation */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* User Select Filter */}
          {hasExpenses && (
            <div className="bg-slate-900 border border-slate-800 p-1.5 rounded-2xl flex items-center">
              <select
                value={userFilter}
                onChange={(e) => startTransition(() => setUserFilter(e.target.value))}
                className="bg-transparent text-xs font-bold text-slate-250 focus:outline-none px-2 py-1 cursor-pointer"
              >
                <option value="all" className="bg-slate-950 text-slate-250">All Members</option>
                {data?.activeUsers?.map((u) => (
                  <option key={u} value={u} className="bg-slate-950 text-slate-250">
                    {u}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-2xl">
            {[
              { id: 'today', label: 'Today' },
              { id: 'last7days', label: 'Last 7 Days' },
              { id: 'last30days', label: 'Last 30 Days' },
              { id: 'custom', label: 'Custom' }
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => startTransition(() => setRangeType(filter.id as 'today' | 'last7days' | 'last30days' | 'custom'))}
                className={`flex-1 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  rangeType === filter.id
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* Custom Date Range Picker */}
          {rangeType === 'custom' && (
            <form onSubmit={handleCustomDateSubmit} className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-2xl animate-in slide-in-from-right duration-250">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-slate-950 border border-slate-850 px-2 py-1.5 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-xs text-slate-500 px-0.5">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-slate-955 border border-slate-850 px-2 py-1.5 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
              <button 
                type="submit" 
                className="px-3.5 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Go
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 2. Top Summary Cards */}
      {activeCards > 0 ? (
        <div className={`grid ${gridColsClass} gap-4`}>
          {/* Total Spent Card */}
          {hasExpenses && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Total Spent</span>
                <span className="text-2xl md:text-3xl font-extrabold text-white mt-1.5 block">₹{formatINR(totalSpent)}</span>
              </div>
              <div className="mt-4">
                {hasDelta ? (
                  <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                    deltaValue > 0 
                      ? 'bg-red-500/10 text-red-400 border border-red-500/10' 
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                  }`}>
                    {deltaValue > 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {Math.abs(deltaValue).toFixed(1)}% vs last {vsLabel}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-550 font-bold block">No comparative data</span>
                )}
              </div>
            </div>
          )}

          {/* Budget Remaining Card */}
          {hasExpenses && hasCategories && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Budget Remaining</span>
                <span className={`text-2xl md:text-3xl font-extrabold mt-1.5 block ${data.remainingBudget >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  ₹{formatINR(data.remainingBudget)}
                </span>
              </div>
              <div className="mt-4">
                <span className="text-[10px] text-slate-500 font-semibold block">
                  Budget target: ₹{formatINR(data.totalPeriodBudget, false)}
                </span>
              </div>
            </div>
          )}

          {/* Average Daily Spend Card */}
          {hasExpenses && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Avg Spent / Day</span>
                <span className="text-2xl md:text-3xl font-extrabold text-white mt-1.5 block">₹{formatINR(data.avgDailySpend)}</span>
              </div>
              <div className="mt-4">
                <span className="text-[10px] text-slate-500 font-semibold block">
                  Spanned over {data.daysCount} {data.daysCount === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>
          )}

          {/* Top Spending Category Card */}
          {hasExpenses && hasCategories && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Top Category</span>
                {data.topCategory ? (
                  <span className="text-2xl md:text-3xl font-extrabold text-indigo-400 mt-1.5 block truncate">
                    {data.topCategory.name}
                  </span>
                ) : (
                  <span className="text-xl font-bold text-slate-500 mt-1.5 block">None</span>
                )}
              </div>
              <div className="mt-4 flex items-center gap-1.5">
                {data.topCategory ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full block border border-black/10 shrink-0" style={{ backgroundColor: data.topCategory.color }} />
                    <span className="text-[10px] text-slate-400 font-bold">₹{formatINR(data.topCategory.amount)} spent</span>
                  </>
                ) : (
                  <span className="text-[10px] text-slate-550 font-bold">No expenses logged</span>
                )}
              </div>
            </div>
          )}

          {/* Income vs Expense Card */}
          {hasIncome && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Net Savings (Period)</span>
                <span className={`text-2xl md:text-3xl font-extrabold mt-1.5 block ${netEarnings >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  ₹{formatINR(netEarnings)}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-1">
                <span className="text-[10px] text-slate-500 font-semibold block truncate">
                  Income: ₹{formatINR(totalIncome, false)} {hasExpenses && `• Spent: ₹${formatINR(totalSpent, false)}`}
                </span>
              </div>
            </div>
          )}

          {/* Total Savings Card */}
          {hasSavings && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Total Savings</span>
                <span className="text-2xl md:text-3xl font-extrabold text-emerald-450 mt-1.5 block">
                  ₹{formatINR(data.totalSavings || 0)}
                </span>
              </div>
              <div className="mt-4">
                <span className="text-[10px] text-slate-500 font-semibold block">
                  Across all active goals
                </span>
              </div>
            </div>
          )}

          {/* Total Outstanding Loans Card */}
          {hasLoans && (
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[10px] md:text-xs font-bold text-slate-450 uppercase tracking-wider block">Outstanding Loans</span>
                <span className="text-2xl md:text-3xl font-extrabold text-amber-450 mt-1.5 block">
                  ₹{formatINR(data.totalOutstandingLoans || 0)}
                </span>
              </div>
              <div className="mt-4">
                <span className="text-[10px] text-slate-500 font-semibold block">
                  Outstanding peer balances
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center text-slate-400">
          <Shield className="w-10 h-10 text-indigo-500 mx-auto mb-2" />
          <p className="font-semibold text-white">No Modules Enabled</p>
          <p className="text-xs text-slate-500 mt-1">
            Please ask your administrator to grant you access to expenses, income, savings, or loans modules.
          </p>
        </div>
      )}

      {/* 3. Middle Section: Donut vs Subcategory Horizontal Bar */}
      {hasExpenses && hasCategories && data.categoryBreakdown && data.categoryBreakdown.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Category breakdown (Donut Chart) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between h-[450px]">
            <div>
              <h3 className="font-extrabold text-white text-base">Spend by Category</h3>
              <p className="text-slate-455 text-xs mt-0.5">Click a slice below to inspect subcategories</p>
            </div>

            {data.categoryBreakdown.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                <Tags className="w-12 h-12 text-slate-650 mb-3" />
                <p className="text-slate-400 text-sm font-medium">No category details</p>
                <p className="text-slate-555 text-xs mt-1">Expenses you log will show category share here</p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-around min-h-0 mt-2">
                {/* Donut Container */}
                <div className="h-44 w-full relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.categoryBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="amount"
                        onClick={(e) => {
                          if (e && e.payload) handleCategoryClick(e.payload);
                        }}
                        className="cursor-pointer"
                      >
                        {data.categoryBreakdown.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.color} 
                            stroke="#0f172a" 
                            strokeWidth={2}
                            className="hover:opacity-85 transition-opacity"
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomDonutTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center total summary */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
                    <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Total</span>
                    <span className="text-lg font-black text-white">₹{formatINR(totalSpent, false)}</span>
                  </div>
                </div>

                {/* Custom HTML Legend */}
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto px-2 mt-2">
                  {data.categoryBreakdown.map((cat) => {
                    const percent = totalSpent > 0 ? (cat.amount / totalSpent) * 100 : 0;
                    const isSelected = selectedCategory?.id === cat.id;

                    return (
                      <button
                        key={cat.id}
                        onClick={() => handleCategoryClick(cat)}
                        className={`w-full flex justify-between items-center text-xs p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                          isSelected 
                            ? 'bg-indigo-500/10 border-indigo-500/25 shadow-inner' 
                            : 'border-transparent hover:bg-slate-850/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span 
                            className="w-2.5 h-2.5 rounded-full block border border-black/10 shrink-0" 
                            style={{ backgroundColor: cat.color }} 
                          />
                          <span className="font-bold text-slate-200 truncate">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-slate-400 font-bold shrink-0">
                          <span>₹{formatINR(cat.amount, false)}</span>
                          <span className="text-[10px] text-slate-550">({percent.toFixed(0)}%)</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Subcategory Drill-down (Horizontal Bar Chart) */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between h-[450px]">
            <div>
              <div className="flex justify-between items-start flex-wrap gap-2">
                <h3 className="font-extrabold text-white text-base">
                  {selectedCategory ? `${selectedCategory.name} Subcategories` : 'Subcategory Drill-down'}
                </h3>
                <span className="text-[9px] bg-slate-950/80 border border-slate-850 px-2 py-0.5 rounded font-bold text-slate-450 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                  <Info className="w-3 h-3 text-indigo-400" />
                  <span>Tap a category slice to drill in</span>
                </span>
              </div>
              <p className="text-slate-455 text-xs mt-0.5">Breakdown of specific tags in selected period</p>
            </div>

            <div className="flex-1 flex flex-col min-h-0 justify-center mt-4">
              {subcategoriesLoading ? (
                <div className="flex flex-col items-center justify-center h-64 gap-2">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                  <span className="text-xs text-slate-400 font-semibold">Lazy-loading subcategory details...</span>
                </div>
              ) : !selectedCategory || subcategories.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center p-6 h-64">
                  <Receipt className="w-12 h-12 text-slate-650 mb-3" />
                  <p className="text-slate-400 text-sm font-medium">No subcategory data available</p>
                  <p className="text-slate-555 text-xs mt-1">Select a category on the left with active purchases to view details</p>
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subcategories}
                      layout="vertical"
                      margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#1e293b" />
                      <XAxis 
                        type="number" 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'semibold' }}
                      />
                      <YAxis 
                        dataKey="name" 
                        type="category" 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#e2e8f0', fontSize: 10, fontWeight: 'bold' }}
                        width={100}
                      />
                      <Tooltip content={<CustomBarTooltip />} cursor={{ fill: '#1e293b', opacity: 0.2 }} />
                      <Bar 
                        dataKey="amount" 
                        radius={[0, 6, 6, 0]}
                      >
                        {subcategories.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={selectedCategory?.color || '#6366f1'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* 4. Daily Spending Spikes (Trend Area Chart) */}
      {hasExpenses && data.dailyTrend && data.dailyTrend.length > 0 && (
        <div className="bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-extrabold text-white text-base">Spending Timeline</h3>
              <p className="text-slate-455 text-xs mt-0.5">Identifies spikes and paydays across the selected filter range</p>
            </div>
            <span className="text-[10px] bg-slate-950/80 border border-slate-850 px-2 py-0.5 rounded-md font-bold text-slate-400 uppercase tracking-wider">
              Daily Total
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis 
                  dataKey="dateLabel" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'semibold' }}
                  dy={8}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'semibold' }}
                />
                <Tooltip content={<CustomTrendTooltip />} cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '3 3' }} />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#6366f1" 
                  strokeWidth={2} 
                  fillOpacity={1} 
                  fill="url(#trendGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. Bottom Section: Budget Progress List vs Spend by Member vs Recent Expenses */}
      {activeBottomLists > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Budget Progress List */}
          {showBudget && data.budgetProgress && (
            <div className={`${bottomColSpanClass} bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between h-[450px]`}>
              <div>
                <h3 className="font-extrabold text-white text-base">Category Budgets Progress</h3>
                <p className="text-slate-455 text-xs mt-0.5">Budget status representing current spend vs targets</p>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-1 mt-4">
                {data.budgetProgress.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center p-6 h-64">
                    <Tags className="w-10 h-10 text-slate-650 mb-2" />
                    <p className="text-slate-400 text-xs">No active category targets</p>
                  </div>
                ) : (
                  data.budgetProgress.map((cat) => {
                    const hasBudget = cat.monthlyBudget > 0;
                    const spent = cat.spent;
                    // Calculate percentage based on total monthly budget directly
                    const percent = hasBudget ? (spent / cat.monthlyBudget) * 100 : 0;
                    const percentClamped = Math.min(percent, 100);

                    // Progress Bar Color mapping
                    // Green under 85%, Amber between 85-99%, Red at 100%+
                    let barColor = 'bg-emerald-500';
                    if (percent >= 100) {
                      barColor = 'bg-red-500';
                    } else if (percent >= 85) {
                      barColor = 'bg-amber-500';
                    }

                    return (
                      <div key={cat.id} className="space-y-1.5">
                        <div className="flex justify-between items-baseline text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full block border border-black/10 shrink-0" style={{ backgroundColor: cat.color }} />
                            <span className="font-bold text-slate-200 truncate">{cat.name}</span>
                          </div>
                          <div className="font-mono text-slate-400 font-bold shrink-0">
                            <span>₹{formatINR(spent, false)}</span>
                            <span className="text-[10px] text-slate-550"> / {hasBudget ? `₹${formatINR(cat.monthlyBudget, false)}` : 'No Limit'}</span>
                          </div>
                        </div>

                        {/* Progress Bar Container */}
                        {hasBudget ? (
                          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                              style={{ width: `${percentClamped}%` }}
                            />
                          </div>
                        ) : (
                          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden flex items-center">
                            <div className="h-0.5 w-full bg-slate-850" />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Spend by Member List */}
          {showMember && data.memberBreakdown && (
            <div className={`${bottomColSpanClass} bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between h-[450px]`}>
              <div>
                <h3 className="font-extrabold text-white text-base">Spend by Member</h3>
                <p className="text-slate-455 text-xs mt-0.5">Total spend attributed per household member</p>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-1 mt-4">
                {!data.memberBreakdown || data.memberBreakdown.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center p-6 h-64">
                    <User className="w-10 h-10 text-slate-650 mb-2" />
                    <p className="text-slate-400 text-xs">No member spendings found</p>
                  </div>
                ) : (
                  data.memberBreakdown.map((member) => {
                    const percent = totalSpent > 0 ? (member.amount / totalSpent) * 100 : 0;
                    return (
                      <div key={member.username} className="space-y-1.5">
                        <div className="flex justify-between items-baseline text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-[10px] font-bold text-indigo-400 shrink-0">
                              {member.username.substring(0, 2).toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-200 truncate">{member.username}</span>
                          </div>
                          <div className="font-mono text-slate-400 font-bold shrink-0">
                            <span>₹{formatINR(member.amount)}</span>
                            <span className="text-[10px] text-slate-550"> ({percent.toFixed(0)}%)</span>
                          </div>
                        </div>
                        {/* Visual bar to show proportion */}
                        <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-indigo-500/60 transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Recent Expenses List */}
          {showRecent && data.recentExpenses && (
            <div className={`${bottomColSpanClass} bg-slate-900 border border-slate-850 rounded-3xl p-5 shadow-xl flex flex-col justify-between h-[450px]`}>
              <div className="flex justify-between items-center mb-4 shrink-0">
                <div>
                  <h3 className="font-extrabold text-white text-base">Recent Period Expenses</h3>
                  <p className="text-slate-455 text-xs mt-0.5">Latest logs recorded inside the selected range</p>
                </div>
                <Link 
                  href="/expenses"
                  className="text-indigo-400 hover:text-indigo-300 font-bold text-xs flex items-center gap-1 transition-colors"
                >
                  <span>Manage Logs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex-1 overflow-y-auto pr-1">
                {data.recentExpenses.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center p-6 h-64">
                    <Receipt className="w-10 h-10 text-slate-650 mb-2" />
                    <p className="text-slate-400 text-xs">No expenses logged in this range</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-850/60">
                    {data.recentExpenses.map((exp) => {
                      const catColor = exp.categoryId?.color || '#6366f1';
                      const catName = exp.categoryId?.name || 'Category';

                      return (
                        <div key={exp._id} className="py-3 flex justify-between items-center gap-3">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: catColor }} />
                              <span className="font-bold text-white text-sm">{catName}</span>
                              {exp.subcategory && (
                                <span className="text-[9px] font-bold text-indigo-455 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.2 rounded-lg">
                                  {exp.subcategory}
                                </span>
                              )}
                              <span className="text-[9px] font-semibold text-slate-400 bg-slate-800 border border-slate-700/60 px-1.5 py-0.2 rounded-md">
                                {exp.user || 'General'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-450 truncate max-w-[250px]">
                              {exp.note || <span className="text-slate-650 italic">no note added</span>}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono text-sm font-black text-white block">₹{formatINR(exp.amount)}</span>
                            <span className="text-[10px] text-slate-550 font-semibold">{format(new Date(exp.date), 'MMM d')}</span>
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
      )}
    </div>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      name?: string;
      color?: string;
      amount: number;
      dateFull?: string;
    };
  }>;
}

const CustomDonutTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const entry = payload[0].payload;
    return (
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl shadow-xl">
        <p className="font-bold text-white text-sm flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
          {entry.name}
        </p>
        <p className="text-indigo-400 text-xs font-bold mt-1">
          Amount: ₹{formatINR(entry.amount)}
        </p>
      </div>
    );
  }
  return null;
};

const CustomBarTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const entry = payload[0].payload;
    return (
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl shadow-xl">
        <p className="font-bold text-white text-sm">{entry.name}</p>
        <p className="text-indigo-400 text-xs font-bold mt-1">
          Spent: ₹{formatINR(entry.amount)}
        </p>
      </div>
    );
  }
  return null;
};

const CustomTrendTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const entry = payload[0].payload;
    return (
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl shadow-xl">
        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">{entry.dateFull}</p>
        <p className="text-white text-sm font-bold mt-1">Spent: ₹{formatINR(entry.amount)}</p>
      </div>
    );
  }
  return null;
}
