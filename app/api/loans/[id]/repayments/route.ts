import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../../lib/db';
import Loan from '../../../../../models/Loan';
import LoanRepayment from '../../../../../models/LoanRepayment';
import { getCurrentSession } from '../../../../../lib/auth';

export const dynamic = 'force-dynamic';

async function updateLoanStatus(loanId: string) {
  const loan = await Loan.findById(loanId);
  if (!loan) return;

  const repayments = await LoanRepayment.find({ loanId });
  const totalRepaid = repayments.reduce((sum, rep) => sum + rep.amount, 0);

  let status: 'outstanding' | 'partially_repaid' | 'fully_repaid' = 'outstanding';
  if (totalRepaid >= loan.amount) {
    status = 'fully_repaid';
  } else if (totalRepaid > 0) {
    status = 'partially_repaid';
  }

  loan.status = status;
  await loan.save();
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const repayments = await LoanRepayment.find({ loanId: id }).sort({ date: -1, createdAt: -1 });
    return NextResponse.json(repayments);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching loan repayments';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { amount, date, note } = body;

    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
    }

    const loanExists = await Loan.findById(id);
    if (!loanExists) {
      return NextResponse.json({ error: 'Loan does not exist' }, { status: 404 });
    }

    const repayment = await LoanRepayment.create({
      loanId: id,
      amount: numAmt,
      date: date ? new Date(date) : new Date(),
      note: note || '',
    });

    // Recalculate status and save
    await updateLoanStatus(id);

    return NextResponse.json(repayment, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating repayment';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
