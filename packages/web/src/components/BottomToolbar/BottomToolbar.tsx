import { type FC } from "react";
import { Z_INDEX_FLOATING_MENU } from "@web/common/constants/web.constants";
import { UpNextBanner } from "@web/components/Sidebar/UpNextCard/UpNextBanner";
import { ToolModePicker } from "./ToolModePicker";

/** Persistent visual mode picker with contextual current-event controls. */
export const BottomToolbar: FC = () => {
  return (
    <div
      className="fixed bottom-4 left-1/2 w-96 max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-surface-panel/90 text-text shadow-xl backdrop-blur-md"
      style={{ zIndex: Z_INDEX_FLOATING_MENU }}
    >
      <UpNextBanner />
      <ToolModePicker />
    </div>
  );
};
