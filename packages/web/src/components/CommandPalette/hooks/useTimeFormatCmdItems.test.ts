import { act, renderHook, waitFor } from "@testing-library/react";
import { UserApi } from "@web/api/user.api";
import {
  initialUserMetadataState,
  useUserMetadataStore,
} from "@web/auth/state/user-metadata.store";
import { useTimeFormatCmdItems } from "./useTimeFormatCmdItems";
import { beforeEach, describe, expect, it, spyOn } from "bun:test";

const updateMetadata = spyOn(UserApi, "updateMetadata");

describe("useTimeFormatCmdItems", () => {
  beforeEach(() => {
    updateMetadata.mockReset();
    updateMetadata.mockResolvedValue({
      preferences: { timeFormat: "24-hour" },
    });
    useUserMetadataStore.setState({ current: {}, status: "loaded" });
  });

  it("offers 24-hour time to users with the default preference", () => {
    const { result } = renderHook(() => useTimeFormatCmdItems());

    expect(result.current[0]?.label).toBe("Switch to 24-hour format");
    expect(result.current[0]?.disabled).toBe(false);
  });

  it("optimistically switches and persists the preference", async () => {
    const { result } = renderHook(() => useTimeFormatCmdItems());

    act(() => result.current[0]?.onClick?.());

    expect(result.current[0]?.label).toBe("Switch to 12-hour format");
    await waitFor(() => {
      expect(updateMetadata).toHaveBeenCalledWith({
        preferences: { timeFormat: "24-hour" },
      });
    });
  });

  it("is unavailable until database-backed metadata has loaded", () => {
    useUserMetadataStore.setState(initialUserMetadataState);

    const { result } = renderHook(() => useTimeFormatCmdItems());

    expect(result.current[0]?.disabled).toBe(true);
  });
});
