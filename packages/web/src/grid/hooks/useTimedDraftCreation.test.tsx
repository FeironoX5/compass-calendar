import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import dayjs from "@core/util/date/dayjs";
import { type GridEventDraft } from "@web/events/event-draft.types";
import { useDraftStore } from "@web/events/stores/draft.store";
import { useTimedDraftCreation } from "./useTimedDraftCreation";
import { afterEach, describe, expect, it, mock } from "bun:test";

const origin = dayjs("2026-08-13T09:00:00.000Z");

function renderHarness() {
  const onDragCancel = mock();
  const onDragFinish = mock((_draft: GridEventDraft) => {});
  const onDragPreview = mock((_draft: GridEventDraft) => {});
  const onFinish = mock((_draft: GridEventDraft) => {});
  const onToolClick = mock((_draft: GridEventDraft) => {});
  const shouldOverrideDrag = mock(() => true);

  function Harness() {
    const { startTimedDraftCreation } = useTimedDraftCreation({
      getStartDate: ({ y }) => origin.add(y, "minute"),
      onDragCancel,
      onDragFinish,
      onDragPreview,
      onFinish,
      onToolClick,
      shouldOverrideDrag,
    });

    return (
      <button onMouseDown={startTimedDraftCreation} type="button">
        Empty time
      </button>
    );
  }

  render(<Harness />);
  return {
    onDragCancel,
    onDragFinish,
    onDragPreview,
    onFinish,
    onToolClick,
    shouldOverrideDrag,
  };
}

afterEach(cleanup);

describe("useTimedDraftCreation tool override", () => {
  it("redirects a click to the active non-edit tool", () => {
    const callbacks = renderHarness();
    const target = screen.getByRole("button", { name: "Empty time" });

    fireEvent.mouseDown(target, { button: 0, clientY: 0 });
    fireEvent.mouseUp(window, { button: 0, clientY: 0 });

    expect(callbacks.shouldOverrideDrag).toHaveBeenCalledTimes(1);
    expect(callbacks.onToolClick).toHaveBeenCalledTimes(1);
    expect(callbacks.onFinish).not.toHaveBeenCalled();
    expect(callbacks.onDragFinish).not.toHaveBeenCalled();
  });

  it("redirects only a moved drag and never starts an event draft preview", () => {
    const callbacks = renderHarness();
    const target = screen.getByRole("button", { name: "Empty time" });

    fireEvent.mouseDown(target, { button: 0, clientY: 0 });
    fireEvent.mouseMove(window, { buttons: 1, clientY: 60 });
    fireEvent.mouseUp(window, { button: 0, clientY: 60 });

    expect(callbacks.onDragPreview).toHaveBeenCalledTimes(1);
    expect(callbacks.onDragFinish).toHaveBeenCalledTimes(1);
    expect(callbacks.onFinish).not.toHaveBeenCalled();
    expect(useDraftStore.getState().gridDraft).toBeNull();
  });

  it("cancels a live event preview when its reset key changes", () => {
    const onFinish = mock((_draft: GridEventDraft) => {});

    function Harness({ resetKey }: { resetKey: string }) {
      const { startTimedDraftCreation } = useTimedDraftCreation({
        getStartDate: ({ y }) => origin.add(y, "minute"),
        onFinish,
        resetKey,
      });

      return (
        <button onMouseDown={startTimedDraftCreation} type="button">
          Empty time
        </button>
      );
    }

    const { rerender } = render(<Harness resetKey="edit" />);
    const target = screen.getByRole("button", { name: "Empty time" });
    fireEvent.mouseDown(target, { button: 0, clientY: 0 });
    fireEvent.mouseMove(window, { buttons: 1, clientY: 60 });
    expect(useDraftStore.getState().gridDraft).not.toBeNull();

    rerender(<Harness resetKey="zone" />);
    expect(useDraftStore.getState().gridDraft).toBeNull();

    fireEvent.mouseMove(window, { buttons: 1, clientY: 90 });
    fireEvent.mouseUp(window, { button: 0, clientY: 90 });
    expect(useDraftStore.getState().gridDraft).toBeNull();
    expect(onFinish).not.toHaveBeenCalled();
  });
});
