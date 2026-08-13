import classNames from "classnames";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
  Focusable,
  type Props as FocusableProps,
} from "@web/components/Focusable/Focusable";

interface AutoResizeTextareaProps
  extends Omit<FocusableProps, "Component" | "rows"> {
  rows?: number;
}

export function AutoResizeTextarea({
  className,
  rows = 1,
  value,
  ...props
}: AutoResizeTextareaProps) {
  const textareaRef = useRef<HTMLElement>(null);

  const resizeToContent = useCallback(() => {
    const textarea = textareaRef.current;
    if (!(textarea instanceof HTMLTextAreaElement)) return;

    textarea.style.height = "0px";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    resizeToContent();
  });

  useEffect(() => {
    const textarea = textareaRef.current;
    if (
      !(textarea instanceof HTMLTextAreaElement) ||
      typeof ResizeObserver === "undefined"
    ) {
      return;
    }

    let observedWidth = textarea.clientWidth;
    const observer = new ResizeObserver(() => {
      if (textarea.clientWidth === observedWidth) return;
      observedWidth = textarea.clientWidth;
      resizeToContent();
    });
    observer.observe(textarea);

    return () => observer.disconnect();
  }, [resizeToContent]);

  return (
    <Focusable
      {...props}
      ref={textareaRef}
      Component="textarea"
      className={classNames(
        "min-h-8.5 w-full resize-none overflow-hidden whitespace-pre-wrap break-words border-0 bg-transparent px-2 py-1 font-semibold text-xl leading-snug outline-none",
        "placeholder:text-text-muted hover:bg-border",
        className,
      )}
      rows={rows}
      value={value}
    />
  );
}
