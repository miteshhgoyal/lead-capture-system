import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/settings";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getSettings();
    return NextResponse.json({ ok: true, settings });
  } catch (error: any) {
    if (error?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    // Page configs are only written by the shuffle action.
    for (const k of ["layoutConfig", "contentConfig", "themeConfig", "sectionOrder", "seed"]) delete body[k];
    if (body.primaryColor !== undefined && body.primaryColor !== "" && !/^#[0-9a-f]{6}$/i.test(body.primaryColor)) {
      return NextResponse.json({ ok: false, error: "Brand colour must be a hex value like #0f766e" }, { status: 400 });
    }
    for (const k of ["contactEmail", "contactPhone", "contactAddress"] as const) {
      if (body[k] !== undefined) body[k] = String(body[k] ?? "").trim().slice(0, 300);
    }
    if (body.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.contactEmail)) {
      return NextResponse.json({ ok: false, error: "Contact email does not look right" }, { status: 400 });
    }
    if (body.contactPhone && !/^\+?[\d\s()-]{6,20}$/.test(body.contactPhone)) {
      return NextResponse.json({ ok: false, error: "Contact phone can only have digits, spaces, brackets, hyphens and a leading +" }, { status: 400 });
    }
    if (body.bynixSignupUrl !== undefined) {
      const u = String(body.bynixSignupUrl ?? "").trim();
      if (u && !/^https:\/\/\S+$/i.test(u)) {
        return NextResponse.json({ ok: false, error: "Bynix sign-up link must be an https:// URL" }, { status: 400 });
      }
      body.bynixSignupUrl = u;
    }
    if (body.clubAccountApiUrl !== undefined) {
      const u = String(body.clubAccountApiUrl ?? "").trim();
      if (u && !/^https?:\/\/\S+$/i.test(u)) {
        return NextResponse.json({ ok: false, error: "Club account API URL must start with https:// (or http://)" }, { status: 400 });
      }
      body.clubAccountApiUrl = u;
    }
    for (const k of ["clubAppAndroidUrl", "clubAppIosUrl", "clubAppWebUrl", "otpcomBaseUrl"] as const) {
      if (body[k] === undefined) continue;
      const u = String(body[k] ?? "").trim();
      if (u && !/^https?:\/\/\S+$/i.test(u)) {
        return NextResponse.json({ ok: false, error: "Links must start with https:// (or http://)" }, { status: 400 });
      }
      body[k] = u;
    }
    for (const k of ["partnerVerifyPhone", "partnerVerifyEmail"] as const) {
      if (body[k] !== undefined) body[k] = body[k] === true;
    }
    if (body.otpcomApiKey !== undefined) body.otpcomApiKey = String(body.otpcomApiKey ?? "").trim().slice(0, 500);
    if (body.clubAccountApiSecret !== undefined) body.clubAccountApiSecret = String(body.clubAccountApiSecret ?? "").trim().slice(0, 500);
    if (body.telegramSenderNames !== undefined) {
      const list: unknown[] = Array.isArray(body.telegramSenderNames)
        ? body.telegramSenderNames
        : String(body.telegramSenderNames ?? "").split(/[\n,]/);
      body.telegramSenderNames = [...new Set(list.map((s) => String(s ?? "").trim()).filter((s) => s.length >= 2 && s.length <= 80))].slice(0, 20);
    }
    const updated = await updateSettings(body);
    try {
      revalidatePath("/");
      revalidatePath("/contact");
      revalidatePath("/disclaimer");
    } catch {
      // Ignore cache revalidation errors
    }
    return NextResponse.json({ ok: true, settings: updated });
  } catch (error: any) {
    if (error?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    console.error("[api/admin/settings PUT] Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to update settings" }, { status: 500 });
  }
}
