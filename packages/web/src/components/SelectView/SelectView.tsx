import {
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useListNavigation,
} from "@floating-ui/react";
import { CaretDownIcon, StarIcon } from "@phosphor-icons/react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import classNames from "classnames";
import { useRef, useState } from "react";
import { ROOT_ROUTES } from "@web/common/constants/routes";
import { Z_INDEX_FLOATING_MENU } from "@web/common/constants/web.constants";
import {
  type DefaultView,
  readDefaultView,
  writeDefaultView,
} from "@web/common/storage/default-view.storage";
import { ShortcutKeys } from "@web/components/Shortcuts/ShortcutKeys";
import { useFloatingLayer } from "@web/shortcuts/floating-layer";
import {
  LIFE_SHORTCUT,
  VIEW_SHORTCUTS,
} from "@web/shortcuts/shortcuts.constants";

interface SelectViewProps {
  /** The date heading text, e.g. "July 2026" or "Monday, July 20". */
  label: string;
  onToday?: () => void;
}

export const SelectView = ({ label, onToday }: SelectViewProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [defaultView, setDefaultView] = useState(readDefaultView);
  const location = useLocation();
  const navigate = useNavigate();
  const listRef = useRef<Array<HTMLElement | null>>([]);
  useFloatingLayer("viewSelect", isOpen);

  const getCurrentView = (): DefaultView => {
    const pathname = location.pathname;
    if (
      pathname === ROOT_ROUTES.DAY ||
      pathname.startsWith(`${ROOT_ROUTES.DAY}/`)
    ) {
      return "day";
    }
    if (pathname === ROOT_ROUTES.WEEK) {
      return "week";
    }
    if (pathname === ROOT_ROUTES.LIFE) {
      return "life";
    }
    return "week";
  };

  const currentView = getCurrentView();

  const options = [
    ...(onToday
      ? [
          {
            label: currentView === "week" ? "This Week" : "Today",
            view: null,
            key: "t",
            onSelect: onToday,
          },
        ]
      : []),
    {
      label: VIEW_SHORTCUTS.day.label,
      view: "day" as const,
      key: VIEW_SHORTCUTS.day.key,
      onSelect: () => navigate({ to: VIEW_SHORTCUTS.day.route }),
    },
    {
      label: VIEW_SHORTCUTS.week.label,
      view: "week" as const,
      key: VIEW_SHORTCUTS.week.key,
      onSelect: () => navigate({ to: VIEW_SHORTCUTS.week.route }),
    },
    {
      label: LIFE_SHORTCUT.label,
      view: "life" as const,
      key: LIFE_SHORTCUT.key,
      onSelect: () => navigate({ to: LIFE_SHORTCUT.route }),
    },
  ];

  const { refs, context } = useFloating({
    open: isOpen,
    onOpenChange: (open) => {
      setIsOpen(open);
      if (open) {
        setActiveIndex(
          options.findIndex((option) => option.view === currentView),
        );
      } else {
        setActiveIndex(null);
        listRef.current = [];
      }
    },
  });

  const click = useClick(context);
  const dismiss = useDismiss(context);
  const listNavigation = useListNavigation(context, {
    listRef,
    activeIndex,
    onNavigate: setActiveIndex,
    loop: true,
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions(
    [click, dismiss, listNavigation],
  );

  const selectOption = (onSelect: () => void) => {
    onSelect();
    setIsOpen(false);
  };

  const selectDefaultView = (view: DefaultView) => {
    writeDefaultView(view);
    setDefaultView(view);
  };

  const dropdownId = "view-select-dropdown";

  return (
    <div className="relative">
      <h1 className="text-text" aria-live="polite">
        <button
          ref={refs.setReference}
          {...getReferenceProps({
            onKeyDown: (e) => {
              // While the list is open, focus can sit on this trigger for a
              // frame - useListNavigation moves it to the active option
              // asynchronously - so a fast ArrowDown+Enter lands Enter here.
              // The button's native Enter-click would then toggle the
              // dropdown closed and LOSE the selection. Commit the active
              // option instead, mirroring the floating element's handler.
              if (
                isOpen &&
                activeIndex !== null &&
                (e.key === "Enter" || e.key === " ")
              ) {
                e.preventDefault();
                const option = options[activeIndex];
                if (option) {
                  selectOption(option.onSelect);
                }
              }
            },
          })}
          type="button"
          className="c-focus-ring flex cursor-pointer items-center gap-1.5 rounded px-1 text-xl transition-colors hover:bg-text/10"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? dropdownId : undefined}
        >
          <span>{label}</span>
          <CaretDownIcon size={14} aria-hidden="true" />
        </button>
      </h1>

      {isOpen && (
        <div
          ref={refs.setFloating}
          {...getFloatingProps({
            onKeyDown: (e) => {
              if (
                activeIndex !== null &&
                (e.key === "Enter" || e.key === " ")
              ) {
                e.preventDefault();
                const option = options[activeIndex];
                if (option) {
                  selectOption(option.onSelect);
                }
              }
            },
          })}
          id={dropdownId}
          data-testid="view-select-dropdown"
          className="absolute inset-inline-start-0 top-full mt-1 min-w-[180px] rounded border border-border bg-surface py-1 shadow-lg"
          style={{ zIndex: Z_INDEX_FLOATING_MENU }}
          role="listbox"
        >
          {options.map((option, index) => {
            const isSelected =
              option.view !== null && currentView === option.view;
            const isActive = activeIndex === index;

            return (
              <div
                key={option.label}
                ref={(node) => {
                  listRef.current[index] = node;
                }}
                {...getItemProps({
                  onClick: () => selectOption(option.onSelect),
                  active: isActive,
                })}
                role="option"
                aria-selected={isSelected}
                tabIndex={isActive ? 0 : -1}
                className={classNames(
                  "c-focus-ring flex min-h-11 w-full cursor-pointer items-center gap-2 whitespace-nowrap px-3 text-left text-sm transition-colors",
                  isSelected ? "text-accent" : "text-text-muted",
                  isActive ? "bg-text/10" : "hover:bg-text/10",
                )}
              >
                <span>{option.label}</span>
                {option.view === null ? (
                  <ShortcutKeys keys={option.key} className="ml-auto" />
                ) : (
                  <button
                    type="button"
                    aria-label={
                      defaultView === option.view
                        ? `${option.label} is the default view`
                        : `Set ${option.label} as default view`
                    }
                    aria-pressed={defaultView === option.view}
                    title={
                      defaultView === option.view
                        ? `${option.label} is the default view`
                        : `Open ${option.label} when Compass starts`
                    }
                    className={classNames(
                      "c-focus-ring ml-auto flex shrink-0 rounded-sm leading-none transition-colors",
                      defaultView === option.view
                        ? "text-accent"
                        : "text-text-muted hover:text-text",
                    )}
                    onClick={(event) => {
                      event.stopPropagation();
                      selectDefaultView(option.view);
                    }}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <StarIcon
                      size={16}
                      weight={defaultView === option.view ? "fill" : "regular"}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
