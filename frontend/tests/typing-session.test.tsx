import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FocusModeContext } from "../src/components/layout/FocusModeContext";
import { TypingSession } from "../src/components/typing/TypingSession";

afterEach(() => cleanup());

function renderSession(onComplete = vi.fn()) {
  const setFocusMode = vi.fn();
  render(
    <FocusModeContext.Provider value={{ focusMode: false, setFocusMode }}>
      <TypingSession mode="assessment" targetText="ab" onComplete={onComplete} />
    </FocusModeContext.Provider>,
  );
  return { input: screen.getByRole("textbox", { name: "Typing input" }), onComplete, setFocusMode };
}

describe("TypingSession interaction", () => {
  it("highlights a wrong character, corrects with Backspace, and submits once", () => {
    const { input, onComplete } = renderSession();
    fireEvent.keyDown(input, { key: "x" });
    expect(document.querySelector(".text-red-600")).not.toBeNull();
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(document.querySelector(".text-red-600")).toBeNull();
    fireEvent.keyDown(input, { key: "a" });
    fireEvent.keyDown(input, { key: "b" });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correctKeystrokes: 2, incorrectKeystrokes: 1, uncorrectedErrors: 0 }));
    const submitted = onComplete.mock.calls[0]?.[0] as { inputEvents: Array<Record<string, unknown>> };
    expect(submitted.inputEvents.some((event) => "correct" in event)).toBe(false);
  });

  it("does not evaluate composition input", () => {
    const { input, onComplete } = renderSession();
    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "a", isComposing: true });
    fireEvent.compositionEnd(input, { data: "a" });

    expect(document.querySelector('span[aria-label="correct"]')).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("keeps the current key highlighted on the virtual keyboard", () => {
    const { input } = renderSession();
    fireEvent.keyDown(input, { key: "a" });
    expect(screen.getByRole("button", { name: "b" }).getAttribute("aria-pressed")).toBe("true");
  });
});
