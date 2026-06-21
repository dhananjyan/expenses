import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import SavingsGoal from '@/models/SavingsGoal';
import SavingsTransaction from '@/models/SavingsTransaction';
import { getCurrentSession } from '@/lib/auth';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

async function updateSavingsGoalCache(goalId: string) {
  const result = await SavingsTransaction.aggregate([
    { $match: { goalId: new mongoose.Types.ObjectId(goalId) } },
    {
      $group: {
        _id: null,
        total: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'deposit'] },
              '$amount',
              { $subtract: [0, '$amount'] }
            ]
          }
        }
      }
    }
  ]);
  const currentAmount = result[0]?.total || 0;
  await SavingsGoal.findByIdAndUpdate(goalId, { currentAmount });
}

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const goalId = searchParams.get('goalId');

    if (!goalId) {
      return NextResponse.json({ error: 'goalId parameter is required' }, { status: 400 });
    }

    const txs = await SavingsTransaction.find({ goalId })
      .populate('createdBy', 'username displayName')
      .sort({ date: -1, createdAt: -1 });

    return NextResponse.json(txs);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching savings transactions';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { goalId, amount, type, date, note } = body;

    if (!goalId) {
      return NextResponse.json({ error: 'goalId is required' }, { status: 400 });
    }
    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
    }
    if (!type || (type !== 'deposit' && type !== 'withdrawal')) {
      return NextResponse.json({ error: 'Type must be deposit or withdrawal' }, { status: 400 });
    }

    const goalExists = await SavingsGoal.findById(goalId);
    if (!goalExists) {
      return NextResponse.json({ error: 'Savings goal does not exist' }, { status: 400 });
    }

    // Check if withdrawal doesn't exceed current goal savings
    if (type === 'withdrawal' && goalExists.currentAmount < numAmt) {
      return NextResponse.json({ error: 'Insufficient funds in savings goal for this withdrawal' }, { status: 400 });
    }

    const newTx = await SavingsTransaction.create({
      goalId,
      amount: numAmt,
      type,
      date: date ? new Date(date) : new Date(),
      note: note || '',
      createdBy: session.userId,
    });

    // Update goal's derived currentAmount cache
    await updateSavingsGoalCache(goalId);

    return NextResponse.json(newTx, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating savings transaction';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
