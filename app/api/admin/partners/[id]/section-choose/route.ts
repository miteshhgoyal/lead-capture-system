import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { canAccessPartner } from "@/lib/admin-scope";
import { requireAdmin } from "@/lib/admin-auth";
import { dbConnect } from "@/lib/db";
import { readJson } from "@/lib/http";
import { Partner, type IPartner } from "@/lib/models/Partner";
import { handleSectionChooseAction } from "@/lib/page-builder/section-api";
import { hit } from "@/lib/rate-limit";

/** Admin-scoped section variant chooser or curated style switch for any partner. */
export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await props.params;
    if (!(await canAccessPartner(admin, id))) return Response.json({ ok: false, error: "Partner not found" }, { status: 404 });
    if (!isValidObjectId(id)) {
      return NextResponse.json({ ok: false, error: "Invalid ID" }, { status: 400 });
    }

    const rl = await hit(`admin_sec_choose_${id}`, 120, 3600);
    if (!rl.ok) {
      return NextResponse.json({ ok: false, error: "Too many section edits" }, { status: 429 });
    }

    await dbConnect();
    const partner = await Partner.findById(id).lean<IPartner | null>();
    if (!partner) {
      return NextResponse.json({ ok: false, error: "Partner not found" }, { status: 404 });
    }

    const raw = await readJson(req);
    const res = await handleSectionChooseAction(partner, raw);
    return NextResponse.json(res.body, { status: res.status });
  } catch (error: unknown) {
    if ((error as { status?: number })?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: "Failed to update section" }, { status: 500 });
  }
}
