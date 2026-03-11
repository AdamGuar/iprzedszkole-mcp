import { z } from "zod";
import { fetchMealPlan } from "../../infra/api/jadlospis.api.js";
import { mapMealPlan } from "../../domain/mappers.js";
import { BadInputError } from "../../shared/errors.js";
import type { ToolContext } from "../tool-context.js";

const inputSchema = z.object({
  childId: z.string().min(1).optional(),
  weekOffset: z.number().int().min(-52).max(52).default(0),
});

export async function getMealPlanTool(args: unknown, ctx: ToolContext) {
  const parsed = inputSchema.safeParse(args ?? {});
  if (!parsed.success) {
    throw new BadInputError("Invalid get_meal_plan input", { issues: parsed.error.issues });
  }

  const childId = parsed.data.childId ?? ctx.defaultChildId;
  if (!childId) {
    throw new BadInputError("Missing childId and PRZEDSZKOLE_CHILD_ID");
  }

  const payload = await ctx.callWithAuthRetry(async () => {
    await ctx.session.ensureAuthenticated();
    return fetchMealPlan(ctx.http, {
      childId,
      weekOffset: parsed.data.weekOffset,
    });
  });

  return mapMealPlan(payload);
}
