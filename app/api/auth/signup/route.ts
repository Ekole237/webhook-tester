
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import fs from 'fs/promises';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'db.json');

interface User {
  id: string;
  email: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || typeof password !== 'string' || password.length === 0) {
      return NextResponse.json({ message: 'Email and a non-empty password are required' }, { status: 400 });
    }

    const dbData = await fs.readFile(dbPath, 'utf-8');
    const db: { users: User[] } = JSON.parse(dbData);

    const userExists = db.users.find((user) => user.email === email);

    if (userExists) {
      return NextResponse.json({ message: 'User already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser: User = {
      id: Date.now().toString(),
      email,
      password: hashedPassword,
    };

    db.users.push(newUser);
    await fs.writeFile(dbPath, JSON.stringify(db, null, 2));

    return NextResponse.json({ message: 'User created successfully' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
