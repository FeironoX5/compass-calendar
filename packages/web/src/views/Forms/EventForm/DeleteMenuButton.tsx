import { Trash } from "@phosphor-icons/react";
import type React from "react";
import MenuItem from "../ActionsMenu/MenuItem";

interface Props {
  onClick: () => void;
  subject?: "Event" | "Zone";
}

export const DeleteMenuButton: React.FC<Props> = ({
  onClick,
  subject = "Event",
}) => {
  return (
    <MenuItem
      onClick={onClick}
      aria-label={`Delete ${subject}`}
      tooltip="Delete"
    >
      <Trash size={16} />
      <span>Delete</span>
    </MenuItem>
  );
};
