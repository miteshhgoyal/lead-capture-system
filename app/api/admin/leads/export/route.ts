import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { requireAdmin } from "@/lib/admin-auth";
import { csvCell } from "@/lib/tables";
import { buildAdminLeadFilter } from "@/lib/admin-leads";

/** "+91..." stays a phone number; anything else typed into the field is neutralised. */
const phoneCell = (p: string) => (/^\+?\d+$/.test(p ?? "") ? `"${p}"` : csvCell(p));

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);

    const query = buildAdminLeadFilter(searchParams);

    await dbConnect();
    const leads = await Lead.find(query as never)
      .select("createdAt name phone email age profession capital country state experience partnerName partnerSlug source status isDuplicate utm_source utm_medium utm_campaign referrer ip device notes")
      .sort({ createdAt: -1 })
      .lean();

    const headers = [
      "Date (UTC)",
      "Name",
      "Phone",
      "Email",
      "Age",
      "Profession",
      "Capital",
      "Country",
      "State",
      "Trading Experience",
      "Partner Name",
      "Partner Slug",
      "Source",
      "Status",
      "Is Duplicate",
      "UTM Source",
      "UTM Medium",
      "UTM Campaign",
      "Referrer",
      "IP Address",
      "Device",
      "Notes",
    ];

    const rows = leads.map((l) => [
      csvCell(l.createdAt ? l.createdAt.toISOString() : ""),
      csvCell(l.name),
      phoneCell(l.phone),
      csvCell(l.email),
      csvCell(l.age),
      csvCell(l.profession),
      csvCell(l.capital),
      csvCell(l.country),
      csvCell(l.state || ""),
      csvCell(l.experience || ""),
      csvCell(l.partnerName),
      csvCell(l.partnerSlug),
      csvCell(l.source),
      csvCell(l.status),
      csvCell(l.isDuplicate ? "Yes" : "No"),
      csvCell(l.utm_source || ""),
      csvCell(l.utm_medium || ""),
      csvCell(l.utm_campaign || ""),
      csvCell(l.referrer || ""),
      csvCell(l.ip || ""),
      csvCell(l.device || ""),
      csvCell(l.notes || ""),
    ]);

    const csvContent =
      "\uFEFF" +
      headers.join(",") +
      "\n" +
      rows.map((row) => row.join(",")).join("\n");

    const filename = `leads_export_${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    if (error?.status === 401) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    console.error("[export leads] Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to export leads" }, { status: 500 });
  }
}
