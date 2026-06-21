import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/db';
import Expense from '../../../models/Expense';
import Category from '../../../models/Category';
import Income from '../../../models/Income';
import SavingsGoal from '../../../models/SavingsGoal';
import Loan from '../../../models/Loan';
import { getCurrentSession } from '../../../lib/auth';
import mongoose from 'mongoose';
import { 
  startOfDay, 
  endOfDay, 
  subDays, 
  addDays, 
  differenceInCalendarDays, 
  format 
} from 'date-fns';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = session.role === 'admin';
    const permissions = session.permissions;

    const hasExpensesView = isAdmin || permissions?.expenses?.view;
    const hasCategoriesView = isAdmin || permissions?.categories?.view;
    const hasIncomeView = isAdmin || permissions?.income?.view;
    const hasSavingsView = isAdmin || permissions?.savings?.view;
    const hasLoansView = isAdmin || permissions?.loans?.view;

    const { searchParams } = request.nextUrl;
    const rangeType = searchParams.get('rangeType') || 'last30days';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const userFilter = searchParams.get('user') || 'all';

    const now = new Date();
    let currentStart = new Date();
    let currentEnd = new Date();
    let prevStart = new Date();
    let prevEnd = new Date();
    let daysCount = 30;

    // 1. Calculate date ranges based on rangeType
    if (rangeType === 'today') {
      currentStart = startOfDay(now);
      currentEnd = endOfDay(now);
      
      prevStart = startOfDay(subDays(now, 1));
      prevEnd = endOfDay(subDays(now, 1));
      daysCount = 1;
    } else if (rangeType === 'last7days') {
      currentStart = startOfDay(subDays(now, 6));
      currentEnd = endOfDay(now);
      
      prevStart = startOfDay(subDays(currentStart, 7));
      prevEnd = endOfDay(subDays(currentStart, 1));
      daysCount = 7;
    } else if (rangeType === 'last30days') {
      currentStart = startOfDay(subDays(now, 29));
      currentEnd = endOfDay(now);
      
      prevStart = startOfDay(subDays(currentStart, 30));
      prevEnd = endOfDay(subDays(currentStart, 1));
      daysCount = 30;
    } else if (rangeType === 'custom') {
      if (!startDate || !endDate) {
        return NextResponse.json(
          { error: 'startDate and endDate are required for custom rangeType' },
          { status: 400 }
        );
      }
      currentStart = startOfDay(new Date(startDate));
      currentEnd = endOfDay(new Date(endDate));
      
      daysCount = differenceInCalendarDays(currentEnd, currentStart) + 1;
      if (daysCount <= 0) daysCount = 1;
      
      prevStart = startOfDay(subDays(currentStart, daysCount));
      prevEnd = endOfDay(subDays(currentStart, 1));
    } else {
      return NextResponse.json({ error: 'Invalid rangeType parameter' }, { status: 400 });
    }

    const responseData: any = {
      daysCount,
      startDate: currentStart.toISOString(),
      endDate: currentEnd.toISOString(),
    };

    // Calculate income total if they have view permissions
    if (hasIncomeView) {
      const incomeResult = await Income.aggregate([
        { $match: { date: { $gte: currentStart, $lte: currentEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      responseData.totalIncome = incomeResult[0]?.total || 0;
    }

    // Calculate savings total if they have view permissions
    if (hasSavingsView) {
      const savingsResult = await SavingsGoal.aggregate([
        { $group: { _id: null, total: { $sum: '$currentAmount' } } }
      ]);
      responseData.totalSavings = savingsResult[0]?.total || 0;
    }

    // Calculate outstanding loans if they have view permissions
    if (hasLoansView) {
      const outstandingLoansResult = await Loan.aggregate([
        { $match: { status: { $in: ['outstanding', 'partially_repaid'] } } },
        {
          $lookup: {
            from: 'loanrepayments',
            localField: '_id',
            foreignField: 'loanId',
            as: 'repayments'
          }
        },
        {
          $project: {
            amount: 1,
            totalRepaid: { $sum: '$repayments.amount' }
          }
        },
        {
          $project: {
            outstanding: { $subtract: ['$amount', '$totalRepaid'] }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$outstanding' }
          }
        }
      ]);
      responseData.totalOutstandingLoans = outstandingLoansResult[0]?.total || 0;
    }

    // Build filter matching queries for expenses
    if (hasExpensesView) {
      interface DashboardMatchStage {
        date: {
          $gte: Date;
          $lte: Date;
        };
        user?: string;
      }

      const matchStage: DashboardMatchStage = {
        date: { $gte: currentStart, $lte: currentEnd }
      };
      if (userFilter !== 'all') {
        matchStage.user = userFilter;
      }

      const prevMatchStage: DashboardMatchStage = {
        date: { $gte: prevStart, $lte: prevEnd }
      };
      if (userFilter !== 'all') {
        prevMatchStage.user = userFilter;
      }

      // Aggregate Current Period Spent
      const currentSpentResult = await Expense.aggregate([
        { $match: matchStage },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      const currentSpent = currentSpentResult[0]?.total || 0;

      // Aggregate Previous Period Spent
      const prevSpentResult = await Expense.aggregate([
        { $match: prevMatchStage },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      const prevSpent = prevSpentResult[0]?.total || 0;

      // Aggregate Daily Spending Trend
      const dailyTrendResult = await Expense.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            totalSpent: { $sum: '$amount' }
          }
        }
      ]);

      const dailyTrend = [];
      for (let i = 0; i < daysCount; i++) {
        const d = addDays(currentStart, i);
        const searchDateStr = format(d, 'yyyy-MM-dd');
        const match = dailyTrendResult.find((res) => res._id === searchDateStr);
        dailyTrend.push({
          dateLabel: format(d, rangeType === 'today' ? 'HH:mm' : 'MMM d'),
          dateFull: format(d, 'yyyy-MM-dd'),
          amount: match ? match.totalSpent : 0
        });
      }

      // Recent Expenses (limit 10) inside the current period
      const recentExpenses = await Expense.find(matchStage)
        .populate('categoryId')
        .sort({ date: -1, createdAt: -1 })
        .limit(10);

      // Aggregate Member Spending Breakdown
      const memberSpentResult = await Expense.aggregate([
        { $match: { date: { $gte: currentStart, $lte: currentEnd } } },
        { $group: { _id: '$user', totalSpent: { $sum: '$amount' } } },
        { $sort: { totalSpent: -1 } }
      ]);
      const memberBreakdown = memberSpentResult.map(res => ({
        username: res._id || 'General',
        amount: res.totalSpent
      }));

      // Get list of all distinct usernames for dropdown filter
      const activeUsers = await Expense.distinct('user');

      // Derived Metrics
      const avgDailySpend = daysCount > 0 ? currentSpent / daysCount : 0;

      responseData.totalSpent = currentSpent;
      responseData.prevSpent = prevSpent;
      responseData.avgDailySpend = avgDailySpend;
      responseData.dailyTrend = dailyTrend;
      responseData.recentExpenses = recentExpenses;
      responseData.memberBreakdown = memberBreakdown;
      responseData.activeUsers = activeUsers;

      // Add Category & Budget related details if categories.view is also true
      if (hasCategoriesView) {
        const categories = await Category.find({});
        const totalMonthlyBudget = categories.reduce((sum, cat) => sum + cat.monthlyBudget, 0);
        const totalPeriodBudget = (totalMonthlyBudget / 30) * daysCount;

        const categoryTotalsResult = await Expense.aggregate([
          { $match: matchStage },
          { $group: { _id: '$categoryId', totalSpent: { $sum: '$amount' } } },
          { $sort: { totalSpent: -1 } }
        ]);

        const categoryBreakdown = categories
          .map((cat) => {
            const match = categoryTotalsResult.find(
              (res) => res._id.toString() === cat._id.toString()
            );
            return {
              id: cat._id.toString(),
              name: cat.name,
              color: cat.color,
              amount: match ? match.totalSpent : 0
            };
          })
          .filter((cat) => cat.amount > 0);

        const budgetProgress = categories.map((cat) => {
          const match = categoryTotalsResult.find(
            (res) => res._id.toString() === cat._id.toString()
          );
          return {
            id: cat._id.toString(),
            name: cat.name,
            color: cat.color,
            monthlyBudget: cat.monthlyBudget,
            spent: match ? match.totalSpent : 0
          };
        });

        const topCatMatch = categoryBreakdown[0];
        const topCategory = topCatMatch
          ? { name: topCatMatch.name, amount: topCatMatch.amount, color: topCatMatch.color }
          : null;

        responseData.totalPeriodBudget = totalPeriodBudget;
        responseData.remainingBudget = totalPeriodBudget - currentSpent;
        responseData.categoryBreakdown = categoryBreakdown;
        responseData.budgetProgress = budgetProgress;
        responseData.topCategory = topCategory;
      }
    }

    return NextResponse.json(responseData);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error compiling dashboard reports';
    return NextResponse.json(
      { error: errMsg },
      { status: 500 }
    );
  }
}
