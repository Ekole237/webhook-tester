
import { NextResponse } from 'next/server';
// No longer need to import `cookies` directly from `next/headers` for clearing cookies

export async function POST() {
  try {
    const response = NextResponse.json({ message: 'Logged out successfully' });
    response.cookies.delete('token');
    return response;
  } catch (error) {
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
