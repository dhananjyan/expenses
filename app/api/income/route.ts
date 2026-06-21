import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/db';
import Income from '../../../models/Income';
import { getCurrentSession } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const source = searchParams.get('source');

    interface IncomeQuery {
      source?: string;
      date?: {
        $gte?: Date;
        $lte?: Date;
      };
    }

    const query: IncomeQuery = {};

    if (source && source !== 'all') {
      query.source = source;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const incomes = await Income.find(query)
      .populate('createdBy', 'username displayName')
      .sort({ date: -1, createdAt: -1 });

    return NextResponse.json(incomes);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching income';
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
    const { amount, source, date, note, isRecurring, recurrenceFrequency } = body;

    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
    }

    if (!source) {
      return NextResponse.json({ error: 'Source is required' }, { status: 400 });
    }

    const newIncome = await Income.create({
      amount: numAmount,
      source,
      date: date ? new Date(date) : new Date(),
      note: note || '',
      isRecurring: !!isRecurring,
      recurrenceFrequency: isRecurring ? recurrenceFrequency : undefined,
      createdBy: session.userId,
    });

    return NextResponse.json(newIncome, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating income';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
