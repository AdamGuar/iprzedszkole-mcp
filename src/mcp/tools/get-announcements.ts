import { z } from "zod";
import { fetchAnnouncements } from "../../infra/api/ogloszenia.api.js";
import { mapAnnouncements } from "../../domain/mappers.js";
import { BadInputError } from "../../shared/errors.js";
import type { ToolContext } from "../tool-context.js";

const inputSchema = z.object({
  childId: z.string().min(1).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
  all: z.boolean().default(true),
});

export async function getAnnouncementsTool(args: unknown, ctx: ToolContext) {
  const parsed = inputSchema.safeParse(args ?? {});
  if (!parsed.success) {
    throw new BadInputError("Invalid get_announcements input", { issues: parsed.error.issues });
  }

  const childId = parsed.data.childId ?? ctx.defaultChildId;
  if (!childId) {
    throw new BadInputError("Missing childId and PRZEDSZKOLE_CHILD_ID");
  }

  const payload = await ctx.callWithAuthRetry(async () => {
    await ctx.session.ensureAuthenticated();
    return fetchAnnouncements(ctx.http, {
      childId,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      all: parsed.data.all,
    });
  });

  return mapAnnouncements(payload);
}
