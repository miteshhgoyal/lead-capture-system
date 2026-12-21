import { revalidatePath } from "next/cache";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { adminOr401 } from "@/lib/admin-auth";
import { creatorAdminId } from "@/lib/admin-scope";
import { invalidateAdminTree } from "@/lib/admin-tree";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { DEFAULT_LANDING_ACCENT } from "@/lib/theme-utils";
import { allocateSlug, parseBulkPartners, type BulkResultRow, type BulkRow } from "@/lib/partner-bulk";

export const maxDuration = 60;

const CONCURRENCY = 10;

/**
 * Creates many partners from CSV text. Admins and sub-admins (sub-admins own what they create).
 * Bad rows are reported and skipped; the rest are still created. Telegram may be blank.
 */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const admin = await adminOr401();
  if (admin instanceof Response) return admin;

  const csv = ((await readJson(req)) as { csv?: unknown } | null)?.csv;
  if (typeof csv !== "string" || !csv.trim()) return fail(400, "Paste your partners or upload a CSV file.");
  const { rows, error } = parseBulkPartners(csv);
  if (error) return fail(400, error);
  if (!rows.length) return fail(400, "No partners found in the CSV.");

  try {
    await dbConnect();
    const valid = rows.filter((r) => !r.error);
    const [slugs, sameEmail] = await Promise.all([
      Partner.distinct("slug"),
      Partner.find({ email: { $in: valid.map((r) => r.email) } }).select("email").lean(),
    ]);
    const taken = new Set<string>(slugs);
    const usedEmails = new Set(sameEmail.map((p) => p.email));
    const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "") || new URL(req.url).origin;

    const createOne = async (row: BulkRow): Promise<BulkResultRow> => {
      const base = { line: row.line, name: row.name, email: row.email };
      if (row.error) return { ...base, status: "failed", error: row.error };
      if (usedEmails.has(row.email)) return { ...base, status: "failed", error: "A partner with this email already exists" };

      const theme = { primaryColor: DEFAULT_LANDING_ACCENT };
      // A second try covers a slug taken by someone else between the lookup and the insert.
      for (let attempt = 0; attempt < 2; attempt++) {
        const slug = allocateSlug(row.name, row.email, taken);
        try {
          await Partner.create({
            name: row.name,
            slug,
            email: row.email,
            phoneCountryCode: row.phoneCountryCode,
            phoneNumber: row.phoneNumber,
            telegramLink: row.telegramLink,
            theme,
            isActive: true,
            createdBy: admin.email,
            createdByAdminId: creatorAdminId(admin),
            ...generatePartnerPage({ theme, name: row.name }, { pro: true, archetype: "webinar" }),
          });
          return { ...base, status: "created", slug, url: `${site}/${slug}`, telegramMissing: !row.telegramLink };
        } catch (e) {
          if ((e as { code?: number }).code === 11000) continue;
          console.error("[admin/partners/bulk] row failed:", e);
          break;
        }
      }
      return { ...base, status: "failed", error: "Could not create this partner. Try again" };
    };

    const results: BulkResultRow[] = [];
    for (let i = 0; i < rows.length; i += CONCURRENCY) {
      results.push(...(await Promise.all(rows.slice(i, i + CONCURRENCY).map(createOne))));
    }

    const created = results.filter((r) => r.status === "created");
    if (created.length) {
      void invalidateAdminTree().catch(() => {});
      try {
        for (const r of created) revalidatePath(`/${r.slug}`);
        revalidatePath("/");
      } catch {
        /* ignore */
      }
    }
    return json({ ok: true, results, created: created.length, failed: results.length - created.length });
  } catch (e) {
    console.error("[admin/partners/bulk]", e);
    return fail(500, "Could not create the partners. Please try again.");
  }
}
