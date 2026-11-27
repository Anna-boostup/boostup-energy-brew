import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Benefits } from "./Benefits";

afterEach(cleanup);

describe("Ingredient layer details", () => {
  it.each(["Stimulanty", "Adaptogeny", "Vitamíny", "Minerály"])("opens and closes %s independently", async (layer) => {
    render(<Benefits />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: `Více o vrstvě ${layer}` });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});