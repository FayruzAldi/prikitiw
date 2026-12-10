import { NextResponse } from 'next/server';
import { getRekonRuntime } from '@/server/rekonRuntime';

export async function GET() {
  const { mockWebhookInbox } = getRekonRuntime();
  return NextResponse.json({ ok: true, count: mockWebhookInbox.length, inbox: mockWebhookInbox });
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const { mockWebhookInbox } = getRekonRuntime();
  const entry = {
    receiptId: `WH-${Date.now()}`,
    dispatchedAt: new Date().toISOString(),
    mode: 'http-post-mock',
    status: 200,
    payload,
  };
  mockWebhookInbox.unshift(entry);
  return NextResponse.json({ ok: true, receipt: entry }, { status: 201 });
}
