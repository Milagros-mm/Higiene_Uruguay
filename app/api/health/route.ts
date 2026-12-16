import { NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: "up" });
  } catch (error) {
    console.error("Health check DB error:", error);
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}
