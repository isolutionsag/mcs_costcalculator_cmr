"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import type { ChatMessage } from "@/lib/store/calculation-store";

export function ChatThread({
  messages,
  isTyping,
}: {
  messages: ChatMessage[];
  isTyping: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const onScroll = () => {
      const distance =
        node.scrollHeight - node.scrollTop - node.clientHeight;
      stickToBottom.current = distance < 48;
    };
    node.addEventListener("scroll", onScroll);
    return () => node.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!stickToBottom.current) return;
    const node = containerRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-6 py-4"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
    >
      <div className="flex flex-col gap-4">
        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className="flex justify-end">
              <p
                className={cn(
                  "max-w-[85%] rounded-lg bg-surface-muted px-4 py-3 text-left text-body text-ink",
                )}
              >
                {message.content}
              </p>
            </div>
          ) : (
            <p key={message.id} className="max-w-[85%] text-body text-ink">
              {message.content}
            </p>
          ),
        )}
        {isTyping ? (
          <p className="text-body text-ink-muted" aria-label="Assistent schreibt">
            <span className="inline-flex gap-1" aria-hidden>
              <span>•</span>
              <span>•</span>
              <span>•</span>
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
