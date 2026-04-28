import { NextResponse, type NextRequest } from "next/server";

import type { DemoItem } from "@/types/demo";

// In-memory store for demo purposes only.
// This is reset on server restart and is NOT for production use.
const items: DemoItem[] = [];

export async function GET() {
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { text?: string };
  const text = body.text?.toString().trim() ?? "";

  const now = new Date().toISOString();

  const item: DemoItem = {
    id: crypto.randomUUID(),
    text,
    updatedAt: now,
  };

  items.push(item);

  return NextResponse.json(item, { status: 201 });
}
