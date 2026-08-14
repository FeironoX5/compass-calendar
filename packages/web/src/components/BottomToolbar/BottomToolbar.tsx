import { type CSSProperties } from "react";
import { Z_INDEX_FLOATING_MENU } from "@web/common/constants/web.constants";
import { SIDEBAR_OCCUPIED_WIDTH_CSS_VARIABLE } from "@web/components/Sidebar/storage/sidebar-width.constants";
import { UpNextBanner } from "@web/components/Sidebar/UpNextCard/UpNextBanner";
import { ToolModePicker } from "./ToolModePicker";

const centeredInMainArea = {
  left: `calc((100vw - var(${SIDEBAR_OCCUPIED_WIDTH_CSS_VARIABLE}, 0px)) / 2)`,
} satisfies CSSProperties;

/** Hover-revealed mode picker centered in the space left of the sidebar. */
export function BottomToolbar() {
  return (
    <div
      className="fixed -bottom-3 w-fit max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-surface-panel/90 text-text shadow-xl backdrop-blur-md transition-[bottom,left] duration-200 ease-out focus-within:bottom-2 hover:bottom-2 motion-reduce:transition-none"
      style={{ ...centeredInMainArea, zIndex: Z_INDEX_FLOATING_MENU }}
    >
      <UpNextBanner />
      <ToolModePicker />
    </div>
  );
}
