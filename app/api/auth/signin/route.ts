
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs/promises';
import path from 'path';
// No longer need to import `cookies` directly from `next/headers` for setting cookies

const dbPath = path.resolve(process.cwd(), 'db.json');
const secret = process.env.JWT_SECRET || 'your-secret-key';

interface User {
  id: string;
  email: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    const dbData = await fs.readFile(dbPath, 'utf-8');
    const db: { users: User[] } = JSON.parse(dbData);

    const user = db.users.find((user) => user.email === email);

    if (!user || !user.password) {
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    let isPasswordValid = false;
    try {
      isPasswordValid = await bcrypt.compare(password, user.password);
    } catch (error) {
      console.error('Error comparing password:', error);
      return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
    }


    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    let token;
    try {
      token = jwt.sign({ userId: user.id, email: user.email }, secret, {
        expiresIn: '1h',
      });
    } catch (error) {
      console.error('Error signing token:', error);
      return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
    }

    const response = NextResponse.json({ message: 'Signed in successfully' });
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== 'development',
      sameSite: 'strict',
      maxAge: 3600,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Error during sign-in:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
