import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

describe("application shell", () => {
  it("navigates from the dashboard to Notes", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(screen.getByRole("link", { name: /notes/i }));

    expect(screen.getByRole("heading", { name: "Notes" })).toBeInTheDocument();
  });
});
