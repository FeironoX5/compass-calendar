import { CheckIcon, CopySimpleIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { showStatusToast } from "@web/common/utils/toast/status-toast.util";
import { type DescriptionReference } from "@web/components/DescriptionEditor/description-links";
import { GitHubInvertocatLogo } from "@web/components/DescriptionEditor/GitHubInvertocatLogo";
import { TodoistLogo } from "@web/components/DescriptionEditor/TodoistLogo";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@web/components/Tooltip/Tooltip";

interface DescriptionReferencesProps {
  references: DescriptionReference[];
}

const COPIED_LABEL_DURATION_MS = 2000;
const COPY_FAILED_TOAST_ID = "description-reference-copy-failed";

function referenceKey(reference: DescriptionReference): string {
  if (reference.kind === "todoist-task")
    return `${reference.kind}:${reference.id}`;
  return `${reference.kind}:${reference.owner}/${reference.repository}:${reference.id}`;
}

function referenceAriaLabel(reference: DescriptionReference): string {
  if (reference.kind === "todoist-task") {
    return `Copy Todoist task ID ${reference.id}`;
  }
  if (reference.kind === "github-issue") {
    return `Copy GitHub issue number ${reference.id}`;
  }
  return `Copy GitHub pull request number ${reference.id}`;
}

function referenceTooltip(reference: DescriptionReference): string {
  if (reference.kind === "todoist-task") return "Copy task ID";
  if (reference.kind === "github-issue") return "Copy issue number";
  return "Copy pull request number";
}

export function DescriptionReferences({
  references,
}: DescriptionReferencesProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const resetTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    },
    [],
  );

  if (references.length === 0) return null;

  const copyReference = async (reference: DescriptionReference) => {
    try {
      await navigator.clipboard.writeText(reference.id);
      setCopiedKey(referenceKey(reference));
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(
        () => setCopiedKey(null),
        COPIED_LABEL_DURATION_MS,
      );
    } catch {
      showStatusToast(COPY_FAILED_TOAST_ID, "Couldn't copy reference");
    }
  };

  return (
    <fieldset className="flex w-full min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="sr-only">Description references</legend>
      {references.map((reference) => {
        const key = referenceKey(reference);
        const copied = copiedKey === key;
        const StatusIcon = copied ? CheckIcon : CopySimpleIcon;
        return (
          <Tooltip key={key} placement="top">
            <TooltipTrigger asChild>
              <button
                aria-label={referenceAriaLabel(reference)}
                className="c-focus-ring flex w-full min-w-0 items-center gap-1.5 rounded-md border border-border bg-surface-overlay px-2 py-1 text-text text-xs transition-colors hover:bg-surface-raised"
                onClick={() => void copyReference(reference)}
                type="button"
              >
                {reference.kind === "todoist-task" ? (
                  <TodoistLogo className="shrink-0" size={16} />
                ) : (
                  <GitHubInvertocatLogo className="shrink-0" size={16} />
                )}
                {reference.kind === "todoist-task" ? (
                  <span className="text-text-muted">Todoist</span>
                ) : (
                  <span className="truncate text-text-muted">
                    {reference.owner}/{reference.repository}
                  </span>
                )}
                <span className="shrink-0 font-mono text-accent">
                  {reference.kind === "todoist-task"
                    ? reference.id
                    : `#${reference.id}`}
                </span>
                <StatusIcon
                  aria-hidden
                  className={
                    copied
                      ? "ml-auto shrink-0 text-accent"
                      : "ml-auto shrink-0 text-text-muted"
                  }
                  size={13}
                  weight="bold"
                />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {copied ? "Copied" : referenceTooltip(reference)}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </fieldset>
  );
}
