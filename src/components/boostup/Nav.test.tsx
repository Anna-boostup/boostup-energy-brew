import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Nav } from "./Nav";

vi.mock("@/lib/cart", () => ({ useCart: () => ({ count: 0, setOpen: vi.fn() }) }));
vi.mock("./Logo", () => ({ Logo: () => <span>BoostUp</span> }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Mobile navigation isolation", () => {
  it("closes the mobile dialog when switching to desktop at 768px", () => {
    const media = new EventTarget();
    const query = Object.assign(media, { matches: false });
    const matchMedia = vi.fn(() => query);
    vi.stubGlobal("matchMedia", matchMedia);
    render(<Nav />);
    fireEvent.click(screen.getByRole("button", { name: "Otevřít menu" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(matchMedia).toHaveBeenCalledWith("(min-width: 768px)");
    act(() => {
      query.matches = true;
      media.dispatchEvent(new Event("change"));
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.pointerEvents).not.toBe("none");
  });

  it("closes the mobile menu when its purchase action is used", () => {
    vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false }));
    render(<Nav />);
    fireEvent.click(screen.getByRole("button", { name: "Otevřít menu" }));
    fireEvent.click(screen.getByRole("dialog").querySelector('a[href="#koupit"]') ?? screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});