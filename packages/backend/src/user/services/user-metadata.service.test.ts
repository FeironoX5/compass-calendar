import { getUserMetadataStore } from "@backend/auth/ports/supertokens.registry";
import userMetadataService from "@backend/user/services/user-metadata.service";
import { describe, expect, it } from "bun:test";

describe("UserMetadataService time format", () => {
  it("writes the time format through the durable metadata store port", async () => {
    await userMetadataService.updateUserMetadata({
      userId: "user-1",
      data: { preferences: { timeFormat: "24-hour" } },
    });

    const persisted = await getUserMetadataStore().getUserMetadata("user-1");

    expect(persisted.metadata.preferences).toEqual({
      timeFormat: "24-hour",
    });
  });

  it("persists and reads the selected Log calendar", async () => {
    const logCalendarId = "6a7def3ff9c1fcba778ade26";

    await userMetadataService.updateUserMetadata({
      userId: "user-1",
      data: { preferences: { logCalendarId } },
    });

    await expect(
      userMetadataService.getUserPreferences("user-1"),
    ).resolves.toEqual({ logCalendarId });
  });
});
