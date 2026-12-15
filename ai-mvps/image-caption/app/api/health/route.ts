import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        status: 'ok',
        service: 'Product listing',
        timestamp: new Date().toISOString(),
    });
}
