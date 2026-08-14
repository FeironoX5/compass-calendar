import { type Response } from "express";
import { ObjectId } from "mongodb";
import { type SessionRequest } from "supertokens-node/framework/express";
import { z } from "zod/v4";
import { BaseError } from "@core/errors/errors.base";
import { Status } from "@core/errors/status.codes";
import { zObjectId } from "@core/types/type.utils";
import {
  CreateZoneInputSchema,
  ReplaceZoneInputSchema,
  ZoneListQuerySchema,
  ZoneListResponseSchema,
  ZoneResponseSchema,
} from "@core/types/zone.contracts";
import { type Res_Promise } from "@backend/common/types/express.types";
import { mapZoneRecord, zoneRecordFields } from "../zone.mapper";
import { ZoneRecordSchema } from "../zone.record";
import { zoneRepository } from "../zone.repository";

const zoneError = (message: string, status = Status.BAD_REQUEST) =>
  new BaseError("Zone request failed", message, status, true);

const parseId = (value: string | undefined): ObjectId => {
  const parsed = zObjectId.safeParse(value);
  if (!parsed.success) throw zoneError("Invalid zone id");
  return parsed.data;
};

const userIdFrom = (req: SessionRequest): ObjectId => {
  const parsed = zObjectId.safeParse(req.session?.getUserId());
  if (!parsed.success) throw zoneError("Invalid session", Status.UNAUTHORIZED);
  return parsed.data;
};

const rejectAsOperational = (res: Res_Promise, cause: unknown) => {
  const error =
    cause instanceof BaseError
      ? cause
      : cause instanceof z.ZodError
        ? zoneError(cause.issues[0]?.message ?? "Invalid zone data")
        : cause;
  return res.promise(Promise.reject(error));
};

class ZoneController {
  list = async (req: SessionRequest, res: Res_Promise) => {
    try {
      const userId = userIdFrom(req);
      const hasRangeQuery =
        req.query["start"] !== undefined || req.query["end"] !== undefined;
      const records = hasRangeQuery
        ? await zoneRepository.list(
            userId,
            ZoneListQuerySchema.parse({
              start: req.query["start"],
              end: req.query["end"],
            }),
          )
        : await zoneRepository.listAll(userId);
      return res.promise(
        ZoneListResponseSchema.parse({ zones: records.map(mapZoneRecord) }),
      );
    } catch (cause) {
      return rejectAsOperational(res, cause);
    }
  };

  create = async (req: SessionRequest, res: Res_Promise) => {
    try {
      const userId = userIdFrom(req);
      const input = CreateZoneInputSchema.parse(req.body);
      const now = new Date();
      const fields = zoneRecordFields(input);
      const record = ZoneRecordSchema.parse({
        ...fields,
        _id: new ObjectId(),
        userId,
        calendarId: new ObjectId(fields.calendarId),
        createdAt: now,
        updatedAt: null,
      });
      const created = await zoneRepository.create(record);
      return res.promise(
        ZoneResponseSchema.parse({ zone: mapZoneRecord(created) }),
      );
    } catch (cause) {
      return rejectAsOperational(res, cause);
    }
  };

  replace = async (req: SessionRequest, res: Res_Promise) => {
    try {
      const userId = userIdFrom(req);
      const id = parseId(req.params["id"]);
      const input = ReplaceZoneInputSchema.parse(req.body);
      const fields = zoneRecordFields(input);
      const replacement = ZoneRecordSchema.omit({
        _id: true,
        userId: true,
        createdAt: true,
      }).parse({
        ...fields,
        calendarId: new ObjectId(fields.calendarId),
        updatedAt: new Date(),
      });
      const updated = await zoneRepository.replace(id, userId, replacement);
      if (!updated) throw zoneError("Zone not found", Status.NOT_FOUND);
      return res.promise(
        ZoneResponseSchema.parse({ zone: mapZoneRecord(updated) }),
      );
    } catch (cause) {
      return rejectAsOperational(res, cause);
    }
  };

  delete = async (req: SessionRequest, res: Response & Res_Promise) => {
    try {
      const deleted = await zoneRepository.delete(
        parseId(req.params["id"]),
        userIdFrom(req),
      );
      if (!deleted) throw zoneError("Zone not found", Status.NOT_FOUND);
      return res.promise({ statusCode: Status.NO_CONTENT });
    } catch (cause) {
      return rejectAsOperational(res, cause);
    }
  };
}

export default new ZoneController();
