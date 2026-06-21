import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import SavingsGoal from '@/models/SavingsGoal';
import { getCurrentSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const goals = await SavingsGoal.find({}).sort({ createdAt: -1 });
    return NextResponse.json(goals);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching savings goals';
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
    const { name, targetAmount, targetDate } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    if (targetAmount === undefined || targetAmount === null) {
      return NextResponse.json({ error: 'Target amount is required' }, { status: 400 });
    }
    const targetAmt = parseFloat(targetAmount);
    if (isNaN(targetAmt) || targetAmt <= 0) {
      return NextResponse.json({ error: 'Target amount must be positive' }, { status: 400 });
    }

    const newGoal = await SavingsGoal.create({
      name: name.trim(),
      targetAmount: targetAmt,
      targetDate: targetDate ? new Date(targetDate) : undefined,
      currentAmount: 0,
    });

    return NextResponse.json(newGoal, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating savings goal';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
