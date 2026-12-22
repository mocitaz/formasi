import type { ChatSession } from "@/lib/chat/runtime";
import { TOOLS } from "@/lib/chat/tools";

export type OpenAIToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
  extra_content?: Record<string, unknown>;
};

export type OpenAIMessage =
  | { role: "system" | "user" | "assistant"; content: string | null; tool_calls?: OpenAIToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export async function aiStreamFetch(
  session: ChatSession,
  endpoint: string,
  apiKey: string,
  model: string,
  messages: OpenAIMessage[],
  useTools: boolean,
  isGemini: boolean,
) {
  const payload: Record<string, unknown> = {
    model,
    messages,
    stream: true,
    ...(isGemini ? { max_tokens: 850 } : { max_completion_tokens: 850, stream_options: { include_usage: true } }),
  };
  if (!isGemini && /^gpt-[56]/i.test(model)) {
    payload.reasoning_effort = "none";
  }
  if (useTools) {
    payload.tools = TOOLS;
    payload.tool_choice = "auto";
  }

  session.connecting();
  const response = await fetch(endpoint, {
    signal: session.signal,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });
  session.streaming();
  return response;
}
