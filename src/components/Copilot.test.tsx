import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UIMessage } from "ai";
import { Copilot } from "./Copilot";

const state = vi.hoisted(() => ({
  messages: [] as UIMessage[],
  sendMessage: vi.fn(),
  status: "ready" as string,
  replace: vi.fn(),
}));

vi.mock("@ai-sdk/react", () => ({
  useChat: () => ({
    messages: state.messages,
    sendMessage: state.sendMessage,
    status: state.status,
    stop: vi.fn(),
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: state.replace }),
}));

function msg(role: UIMessage["role"], parts: unknown[]): UIMessage {
  return { id: role, role, parts } as UIMessage;
}

beforeEach(() => {
  state.messages = [];
  state.status = "ready";
  state.sendMessage.mockClear();
  state.replace.mockClear();
});

describe("Copilot", () => {
  it("renders assistant text", () => {
    state.messages = [msg("assistant", [{ type: "text", text: "You have 3 bugs" }])];
    render(<Copilot chatId="c1" initialMessages={[]} />);
    expect(screen.getByText("You have 3 bugs")).toBeInTheDocument();
  });

  it("renders a tool call with its name and links to returned sessions", () => {
    state.messages = [
      msg("assistant", [
        {
          type: "tool-listSessions",
          toolCallId: "t1",
          state: "output-available",
          output: [{ id: "sess-abc" }],
        },
      ]),
    ];
    render(<Copilot chatId="c1" initialMessages={[]} />);
    expect(screen.getByText(/listSessions/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /sess-abc/ });
    expect(link).toHaveAttribute("href", "/dashboard/sessions/sess-abc");
  });

  it("submits the input via sendMessage and clears it", async () => {
    const user = userEvent.setup();
    render(<Copilot chatId="c1" initialMessages={[]} />);
    const input = screen.getByRole("textbox");
    await user.type(input, "what broke today?");
    await user.click(screen.getByRole("button", { name: /send/i }));
    expect(state.sendMessage).toHaveBeenCalledWith({ text: "what broke today?" });
    expect(input).toHaveValue("");
  });
});
