import classNames from "classnames";
import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";

interface ZoneFrameHeaderProps {
  color: string;
  isInteractive?: boolean;
  isSelected?: boolean;
  label: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onMouseDown?: (event: MouseEvent<HTMLButtonElement>) => void;
  zoneTop?: number;
}

/** A vertical zone label that moves into the hours gutter while stuck. */
export function ZoneFrameHeader({
  color,
  isInteractive = true,
  isSelected = false,
  label,
  onClick,
  onMouseDown,
  zoneTop = Number.POSITIVE_INFINITY,
}: ZoneFrameHeaderProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    const scrollRegion = ref.current?.closest<HTMLElement>(
      '[aria-label="Timed events grid"]',
    );
    if (!scrollRegion) return;

    const update = () => setIsStuck(scrollRegion.scrollTop + 4 > zoneTop);
    update();
    scrollRegion.addEventListener("scroll", update, { passive: true });
    return () => scrollRegion.removeEventListener("scroll", update);
  }, [zoneTop]);

  const style = {
    backgroundColor: `color-mix(in srgb, ${color} 32%, var(--surface) 68%)`,
    borderColor: color,
  } satisfies CSSProperties;

  return (
    <button
      aria-label={`Select zone: ${label}`}
      className={classNames(
        "sticky top-1 left-0 z-3 flex max-h-[calc(100%-0.5rem)] min-w-7 items-center overflow-hidden rounded-r-xs border px-2 py-2 font-semibold text-text text-xs leading-none transition-transform [text-orientation:mixed] [writing-mode:vertical-rl]",
        isStuck && "-translate-x-[calc(100%+6px)]",
        isSelected && "outline-2 outline-text outline-offset-1",
      )}
      data-stuck={isStuck ? "true" : undefined}
      onClick={isInteractive ? onClick : undefined}
      onMouseDown={isInteractive ? onMouseDown : undefined}
      ref={ref}
      style={style}
      tabIndex={isInteractive ? 0 : -1}
      title={label}
      type="button"
    >
      <span className="truncate">{label}</span>
    </button>
  );
}
