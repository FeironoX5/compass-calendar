import { cleanup, render } from "@testing-library/react";
import {
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_DIVIDER_WIDTH,
  SIDEBAR_OCCUPIED_WIDTH_CSS_VARIABLE,
} from "@web/components/Sidebar/storage/sidebar-width.constants";
import { ResizableSidebarPanel } from "./ResizableSidebarPanel";
import { afterEach, describe, expect, it } from "bun:test";

afterEach(cleanup);

describe("ResizableSidebarPanel toolbar layout contract", () => {
  it("publishes the occupied sidebar width and clears it when closed", () => {
    const { rerender } = render(
      <ResizableSidebarPanel isOpen>
        <div>Sidebar</div>
      </ResizableSidebarPanel>,
    );

    expect(
      document.documentElement.style.getPropertyValue(
        SIDEBAR_OCCUPIED_WIDTH_CSS_VARIABLE,
      ),
    ).toBe(`${SIDEBAR_DEFAULT_WIDTH + SIDEBAR_DIVIDER_WIDTH}px`);

    rerender(
      <ResizableSidebarPanel isOpen={false}>
        <div>Sidebar</div>
      </ResizableSidebarPanel>,
    );

    expect(
      document.documentElement.style.getPropertyValue(
        SIDEBAR_OCCUPIED_WIDTH_CSS_VARIABLE,
      ),
    ).toBe("0px");
  });
});
