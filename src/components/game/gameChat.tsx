import type { Lobby } from "../types";
import { useState, useRef, useEffect } from "react";
import "./gameChat.css";

interface ChatProps {
  lobby: Lobby;
  onSendMessage: (message: string) => void;
}

export default function gameChat({ lobby, onSendMessage }: ChatProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lobby.messages]);

  const handleSendMessage = () => {
    if (!input.trim()) return;
    onSendMessage(input);
    setInput("");
  };

  return (
    <div className="chatPanel">
      <h3>Chat</h3>

      <div className="messagesContainer">
        {lobby.messages.map((msg, i) => (
          <div key={i} className="message">
            <span
              className={
                msg.playerID === "SYSTEM" ? "systemText" : "playerName"
              }
            >
              {msg.playerName}:
            </span>
            <span
              className={
                msg.playerID === "SYSTEM" ? "systemText" : "playerText"
              }
            >
              {" "}
              {msg.text}
            </span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
        placeholder="Type a message..."
      />
    </div>
  );
}
