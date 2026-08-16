import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type express from "express";
import { Logger } from "@core/logger/winston.logger";
import { CommonRoutesConfig } from "@backend/common/common.routes.config";
import { requireCompassMcpAccess } from "./compass-mcp.auth";
import { createCompassMcpServer } from "./compass-mcp.server";

const logger = Logger("app:mcp");

const handlePost = async (
  request: express.Request,
  response: express.Response,
): Promise<void> => {
  const server = createCompassMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(request, response, request.body);
  } catch (error: unknown) {
    logger.error(
      `Compass MCP request failed: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    );
    if (!response.headersSent) {
      response.status(500).json({ error: "Compass MCP request failed" });
    }
  } finally {
    await server.close();
  }
};

const methodNotAllowed = (
  _request: express.Request,
  response: express.Response,
): void => {
  response.setHeader("Allow", "POST");
  response.sendStatus(405);
};

export class CompassMcpRoutes extends CommonRoutesConfig {
  constructor(app: express.Application) {
    super(app, "CompassMcpRoutes");
  }

  configureRoutes(): express.Application {
    this.app
      .route("/api/mcp")
      .all(requireCompassMcpAccess)
      .post(handlePost)
      .all(methodNotAllowed);

    return this.app;
  }
}
