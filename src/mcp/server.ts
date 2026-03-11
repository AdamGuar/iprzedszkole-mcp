import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { Logger } from "pino";
import type { ToolContext } from "./tool-context.js";
import { getAnnouncementsTool } from "./tools/get-announcements.js";
import { getMealPlanTool } from "./tools/get-meal-plan.js";
import { getMessagesTool } from "./tools/get-messages.js";
import { getMessageDetailTool } from "./tools/get-message-detail.js";
import { AppError } from "../shared/errors.js";

function toolSuccess(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function toolError(error: unknown) {
  if (error instanceof AppError) {
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              code: error.code,
              message: error.message,
              retriable: error.retriable,
              details: error.details,
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  return {
    content: [{ type: "text" as const, text: JSON.stringify({ code: "INTERNAL", message: String(error) }, null, 2) }],
  };
}

export function createMcpServer(ctx: ToolContext, logger: Logger): McpServer {
  const server = new McpServer({ name: "przedszkole-mcp", version: "0.1.0" });

  server.tool(
    "get_announcements",
    "Read tablica ogloszen list for a child",
    {
      childId: z.string().optional(),
      page: z.number().int().min(1).optional(),
      pageSize: z.number().int().min(1).max(50).optional(),
      all: z.boolean().optional(),
    },
    async (args, _extra) => {
      try {
        const data = await getAnnouncementsTool(args, ctx);
        return toolSuccess(data);
      } catch (error) {
        logger.error({ err: error, tool: "get_announcements" }, "Tool failed");
        return toolError(error);
      }
    },
  );

  server.tool(
    "get_meal_plan",
    "Read jadlospis for a child and week offset",
    {
      childId: z.string().optional(),
      weekOffset: z.number().int().optional(),
    },
    async (args, _extra) => {
      try {
        const data = await getMealPlanTool(args, ctx);
        return toolSuccess(data);
      } catch (error) {
        logger.error({ err: error, tool: "get_meal_plan" }, "Tool failed");
        return toolError(error);
      }
    },
  );

  server.tool(
    "get_messages",
    "Read wiadomosci list from inbox or outbox",
    {
      box: z.enum(["inbox", "outbox"]).optional(),
      page: z.number().int().min(0).optional(),
      pageSize: z.number().int().min(1).max(100).optional(),
    },
    async (args, _extra) => {
      try {
        const data = await getMessagesTool(args, ctx);
        return toolSuccess(data);
      } catch (error) {
        logger.error({ err: error, tool: "get_messages" }, "Tool failed");
        return toolError(error);
      }
    },
  );

  server.tool(
    "get_message_detail",
    "Read a single wiadomosc detail by id",
    {
      messageId: z.number().int().positive(),
    },
    async (args, _extra) => {
      try {
        const data = await getMessageDetailTool(args, ctx);
        return toolSuccess(data);
      } catch (error) {
        logger.error({ err: error, tool: "get_message_detail" }, "Tool failed");
        return toolError(error);
      }
    },
  );

  return server;
}
