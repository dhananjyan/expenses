import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/db';
import User from '../../../models/User';
import bcrypt from 'bcryptjs';
import { getCurrentSession } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const users = await User.find({}).sort({ username: 1 });
    return NextResponse.json(users);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching users';
    return NextResponse.json({ error: errMsg }, { status: 550 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { username, password, displayName, role, permissions } = body;

    if (!username || !username.trim()) {
      return NextResponse.json({ error: 'Username is required' }, { status: 400 });
    }
    if (!password || !password.trim()) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }
    if (!displayName || !displayName.trim()) {
      return NextResponse.json({ error: 'Display Name is required' }, { status: 400 });
    }

    const normUsername = username.toLowerCase().trim();
    const userExists = await User.findOne({ username: normUsername });
    if (userExists) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      username: normUsername,
      passwordHash,
      displayName: displayName.trim(),
      role: role || 'member',
      permissions: permissions || {
        dashboard: { view: true },
        expenses: { view: true, edit: true },
        categories: { view: true, edit: false },
        income: { view: true, edit: true },
        savings: { view: false, edit: false },
        loans: { view: true, edit: true },
        users: { view: false, edit: false },
      },
      isActive: true,
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating user';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
