import { z } from "zod";
import { fetchMessageDetail } from "../../infra/api/komunikator.api.js";
import { mapMessageDetail } from "../../domain/mappers.js";
import { BadInputError } from "../../shared/errors.js";
import type { ToolContext } from "../tool-context.js";

const inputSchema = z.object({
  messageId: z.number().int().positive(),
});

export async function getMessageDetailTool(args: unknown, ctx: ToolContext) {
  const parsed = inputSchema.safeParse(args ?? {});
  if (!parsed.success) {
    throw new BadInputError("Invalid get_message_detail input", { issues: parsed.error.issues });
  }

  const payload = await ctx.callWithAuthRetry(async () => {
    await ctx.session.ensureAuthenticated();
    return fetchMessageDetail(ctx.http, parsed.data.messageId);
  });

  return mapMessageDetail(payload);
}
