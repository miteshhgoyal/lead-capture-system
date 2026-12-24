import { isValidObjectId } from "mongoose";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { dbConnect } from "@/lib/db";
import { fail } from "@/lib/http";
import { Broadcast } from "@/lib/models/Broadcast";
import { serveMedia } from "@/lib/telegram/broadcast-media";

/** A photo or video of a broadcast, for the history and the message log. */
export async function GET(req: Request, props: { params: Promise<{ id: string; n: string }> }): Promise<Response> {
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  const { id, n } = await props.params;
  if (!isValidObjectId(id)) return fail(404, "not_found");
  await dbConnect();
  return serveMedia(req, await Broadcast.findById(id).select("media").lean(), n);
}
