import { type ClientSession, type ObjectId } from "mongodb";
import { type ZoneListQuery } from "@core/types/zone.contracts";
import mongoService from "@backend/common/services/mongo.service";
import { type ZoneRecord } from "./zone.record";

class ZoneRepository {
  listAll(userId: ObjectId): Promise<ZoneRecord[]> {
    return mongoService.zone
      .find({ userId })
      .sort({ "schedule.start": 1 })
      .toArray();
  }

  list(userId: ObjectId, query: ZoneListQuery): Promise<ZoneRecord[]> {
    return mongoService.zone
      .find({
        userId,
        $or: [
          { "recurrence.kind": "series" },
          {
            "recurrence.kind": "single",
            "schedule.start": { $lt: new Date(query.end) },
            "schedule.end": { $gt: new Date(query.start) },
          },
        ],
      })
      .sort({ "schedule.start": 1 })
      .toArray();
  }

  async create(record: ZoneRecord): Promise<ZoneRecord> {
    await mongoService.zone.insertOne(record);
    return record;
  }

  async replace(
    id: ObjectId,
    userId: ObjectId,
    replacement: Omit<ZoneRecord, "_id" | "userId" | "createdAt">,
  ): Promise<ZoneRecord | null> {
    return mongoService.zone.findOneAndUpdate(
      { _id: id, userId },
      { $set: replacement, $unset: { calendarId: "" } },
      { returnDocument: "after" },
    );
  }

  async delete(id: ObjectId, userId: ObjectId): Promise<boolean> {
    const result = await mongoService.zone.deleteOne({ _id: id, userId });
    return result.deletedCount === 1;
  }

  async deleteByUserId(
    userId: ObjectId,
    session?: ClientSession,
  ): Promise<{ deletedCount: number }> {
    const result = await mongoService.zone.deleteMany({ userId }, { session });
    return { deletedCount: result.deletedCount };
  }
}

export const zoneRepository = new ZoneRepository();
