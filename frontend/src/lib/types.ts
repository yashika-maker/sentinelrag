import type { Source } from "./api";

export type View = "landing" | "login" | "onboard" | "chat" | "admin";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  // assistant-only
  thinking?: boolean;
  thinkingLabel2?: boolean;
  blocked?: boolean;
  guardrail?: string;
  fullText?: string;
  query?: string;
  sources?: Source[];
  chunksUsed?: number;
  messageId?: string;
  done?: boolean;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
}
