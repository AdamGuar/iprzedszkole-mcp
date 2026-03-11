import { z } from "zod";
import { fetchMessages, type MessageBox } from "../../infra/api/komunikator.api.js";
import { mapMessageList } from "../../domain/mappers.js";
import { BadInputError } from "../../shared/errors.js";
import type { ToolContext } from "../tool-context.js";

const inputSchema = z.object({
  box: z.enum(["inbox", "outbox"]).default("inbox"),
  page: z.number().int().min(0).default(0),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export async function getMessagesTool(args: unknown, ctx: ToolContext) {
  const parsed = inputSchema.safeParse(args ?? {});
  if (!parsed.success) {
    throw new BadInputError("Invalid get_messages input", { issues: parsed.error.issues });
  }

  const payload = await ctx.callWithAuthRetry(async () => {
    await ctx.session.ensureAuthenticated();
    return fetchMessages(ctx.http, {
      box: parsed.data.box as MessageBox,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
  });

  return mapMessageList(payload);
}
