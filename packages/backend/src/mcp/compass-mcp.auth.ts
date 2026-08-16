import { type NextFunction, type Request, type Response } from "express";
import { CONFIG } from "@backend/common/constants/config.constants";
import { timingSafeEqual } from "node:crypto";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

const hostnameFromRequest = (request: Request): string => {
  const host = request.get("host") ?? "";
  if (host.startsWith("[")) return host.slice(0, host.indexOf("]") + 1);
  return host.split(":", 1)[0] ?? "";
};

const secretsMatch = (actual: string, expected: string): boolean => {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return (
    actualBytes.length === expectedBytes.length &&
    timingSafeEqual(actualBytes, expectedBytes)
  );
};

export const requireCompassMcpAccess = (
  request: Request,
  response: Response,
  next: NextFunction,
): void => {
  if (!CONFIG.MCP_ENABLED) {
    response.sendStatus(404);
    return;
  }

  if (!LOOPBACK_HOSTS.has(hostnameFromRequest(request))) {
    response.sendStatus(403);
    return;
  }

  const authorization = request.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  if (!CONFIG.MCP_API_KEY || !secretsMatch(token, CONFIG.MCP_API_KEY)) {
    response.setHeader("WWW-Authenticate", "Bearer");
    response.sendStatus(401);
    return;
  }

  next();
};
