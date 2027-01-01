import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutosave } from "./useAutosave";

const save = vi.fn<(value: string) => Promise<boolean>>();
const open = () => renderHook(({ text }) => useAutosave(text, save), { initialProps: { text: "a" } });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  save.mockReset().mockResolvedValue(true);
});
afterEach(() => vi.useRealTimers());

describe("useAutosave", () => {
  it("saves once, a moment after the last change", async () => {
    const { result, rerender } = open();
    await wait(2000);
    expect(save).not.toHaveBeenCalled();

    rerender({ text: "ab" });
    await wait(500);
    rerender({ text: "abc" });
    await wait(500);
    expect(save).not.toHaveBeenCalled();
    await wait(500);

    expect(save.mock.calls).toEqual([["abc"]]);
    expect(result.current.state).toBe("saved");
    await wait(2000);
    expect(result.current.state).toBe("idle");
  });

  it("saves what was just typed when the field is closed", () => {
    const { rerender, unmount } = open();
    rerender({ text: "ab" });
    unmount();
    expect(save.mock.calls).toEqual([["ab"]]);
  });

  it("tries again after a failure, and not once it is saved", async () => {
    save.mockResolvedValueOnce(false);
    const { result, rerender } = open();
    rerender({ text: "ab" });
    await wait(1000);
    expect(result.current.state).toBe("idle");

    await act(() => result.current.saveNow());
    await act(() => result.current.saveNow());
    expect(save.mock.calls).toEqual([["ab"], ["ab"]]);
  });
});
