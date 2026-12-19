import { handleBotRoute } from "@/bot/routes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
/** Owner broadcasts (rewrite + one post per group) run after the webhook answers; give them time. */
export const maxDuration = 300;

async function handle(req: Request, ctx: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await ctx.params;
  return handleBotRoute(req, path);
}

export { handle as GET, handle as POST };
