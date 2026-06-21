import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/db';
import Loan from '../../../models/Loan';
import LoanRepayment from '../../../models/LoanRepayment';
import { getCurrentSession } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const loans = await Loan.find({})
      .populate('createdBy', 'username displayName')
      .sort({ createdAt: -1 });

    const loansWithRepayments = await Promise.all(loans.map(async (loan) => {
      const repayments = await LoanRepayment.find({ loanId: loan._id });
      const totalRepaid = repayments.reduce((sum, rep) => sum + rep.amount, 0);
      return {
        ...loan.toObject(),
        totalRepaid,
        balance: loan.amount - totalRepaid,
      };
    }));

    return NextResponse.json(loansWithRepayments);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching loans';
    return NextResponse.json({ error: errMsg }, { status: 550 });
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
    const { friendName, amount, dateLent, dueDate, note } = body;

    if (!friendName || !friendName.trim()) {
      return NextResponse.json({ error: 'Friend name is required' }, { status: 400 });
    }
    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
    }

    const newLoan = await Loan.create({
      friendName: friendName.trim(),
      amount: numAmt,
      dateLent: dateLent ? new Date(dateLent) : new Date(),
      dueDate: dueDate ? new Date(dueDate) : undefined,
      note: note || '',
      status: 'outstanding',
      createdBy: session.userId,
    });

    return NextResponse.json(newLoan, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating loan';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
