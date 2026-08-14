import { type ClientSession, type ObjectId } from "mongodb";
import { zObjectId } from "@core/types/type.utils";
import mongoService from "@backend/common/services/mongo.service";

class CalendarService {
  /**
   * Get every calendar record owned by a user.
   *
   * Takes an optional session so a caller deleting inside a transaction reads
   * the same snapshot it is writing to, rather than the committed state.
   */
  list = async (userId: ObjectId | string, session?: ClientSession) => {
    return mongoService.calendar
      .find({ userId: zObjectId.parse(userId) }, { session })
      .toArray();
  };

  /**
   * Delete all calendars for a user.
   */
  async deleteAllByUser(userId: ObjectId | string, session?: ClientSession) {
    return mongoService.calendar.deleteMany(
      { userId: zObjectId.parse(userId) },
      { session },
    );
  }
}

export default new CalendarService();
