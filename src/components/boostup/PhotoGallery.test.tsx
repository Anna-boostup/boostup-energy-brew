import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoGalleryFrame } from "./PhotoGallery";

const carousel = vi.hoisted(() => ({ scrollTo: vi.fn() }));
vi.mock("embla-carousel-react", () => ({
  default: () => [() => {}, carousel],
}));

let reportVisibility: IntersectionObserverCallback | undefined;
const pageScroll = vi.fn();
const elementScroll = vi.fn();

function visibility(isIntersecting: boolean) {
  act(() => {
    reportVisibility?.(
      [{ isIntersecting } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
  });
}

function advance() {
  act(() => { vi.advanceTimersByTime(4500); });
}

function activeIndex(container: HTMLElement) {
  return Number(container.querySelector('img[aria-hidden="false"]')?.parentElement?.dataset["idx"]);
}

describe("Photo gallery scroll isolation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    reportVisibility = undefined;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { reportVisibility = callback; }
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    window.scrollTo = pageScroll;
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: elementScroll });
    Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: elementScroll });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("leaves an off-screen gallery idle when opening or reading another section", () => {
    const { container } = render(<PhotoGalleryFrame />);
    advance();
    expect(activeIndex(container)).toBe(0);
    visibility(true);
    advance();
    expect(activeIndex(container)).toBe(1);
    visibility(false);
    advance();
    expect(activeIndex(container)).toBe(1);
  });

  it("never uses native scrolling for initial display, autoplay or either arrow", () => {
    const { getByRole } = render(<PhotoGalleryFrame />);
    visibility(true);
    advance();
    fireEvent.click(getByRole("button", { name: "Další fotka" }));
    fireEvent.click(getByRole("button", { name: "Předchozí fotka" }));
    expect(pageScroll).not.toHaveBeenCalled();
    expect(elementScroll).not.toHaveBeenCalled();
    expect(carousel.scrollTo).toHaveBeenCalledWith(1, false);
  });

  it("does not autoplay with reduced motion but still allows manual browsing", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const { container, getByRole } = render(<PhotoGalleryFrame />);
    visibility(true);
    advance();
    expect(activeIndex(container)).toBe(0);
    fireEvent.click(getByRole("button", { name: "Další fotka" }));
    expect(activeIndex(container)).toBe(1);
    expect(carousel.scrollTo).toHaveBeenCalledWith(1, true);
  });
});