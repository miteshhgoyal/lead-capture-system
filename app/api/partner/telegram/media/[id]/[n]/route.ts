import { isValidObjectId } from "mongoose";
import { dbConnect } from "@/lib/db";
import { fail } from "@/lib/http";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery } from "@/lib/models/Delivery";
import { partnerOr401 } from "@/lib/partner-auth";
import { serveMedia } from "@/lib/telegram/broadcast-media";

/** A photo or video of a message sent to this partner, so they see what they approve. `id` is their delivery. */
export async function GET(req: Request, props: { params: Promise<{ id: string; n: string }> }): Promise<Response> {
  const partner = await partnerOr401();
  if (partner instanceof Response) return partner;
  const { id, n } = await props.params;
  if (!isValidObjectId(id)) return fail(404, "not_found");
  await dbConnect();
  const d = await Delivery.findOne({ _id: id, partnerId: partner._id }).select("broadcastId").lean();
  return serveMedia(req, d ? await Broadcast.findById(d.broadcastId).select("media").lean() : null, n);
}
