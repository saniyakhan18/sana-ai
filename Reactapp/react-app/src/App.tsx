
import { useState } from "react";
import "./App.css";

import {
  Zap,
  Code2,
  BookOpen,
  Sparkles,
  Paperclip,
  Send,
  PanelLeftClose,
  PanelLeftOpen,
  Home,
  History,
  Info,
  Settings,
  Plus,
  MessageSquare,
  Trash2,
} from "lucide-react";

type Message = {
  role: "user" | "model";
  content: string;
};

type Chat = {
  conversationId: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

const STORAGE_KEY = "sana-ai-chat-history";

function readSavedChats(): Chat[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function App() {
  const [savedChats, setSavedChats] = useState<Chat[]>(readSavedChats);

  const [conversationId, setConversationId] = useState<string | null>(
    () => readSavedChats()[0]?.conversationId ?? null
  );

  const [messages, setMessages] = useState<Message[]>(
    () => readSavedChats()[0]?.messages ?? []
  );

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Save chat history
  const saveChats = (chats: Chat[]) => {
    setSavedChats(chats);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  };

  // New Chat
  const newChat = () => {
    setConversationId(null);
    setMessages([]);
    setMessage("");
  };

  // Open old conversation
  const openChat = (chat: Chat) => {
    setConversationId(chat.conversationId);
    setMessages(chat.messages);
    setMessage("");
  };

  // Delete one conversation
  const deleteChat = (id: string) => {
    const updatedChats = savedChats.filter(
      (chat) => chat.conversationId !== id
    );

    saveChats(updatedChats);

    if (conversationId === id) {
      setConversationId(null);
      setMessages([]);
    }
  };

  // Send Message
  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content: userMessage },
    ];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/chat/send",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: userMessage,
            ...(conversationId ? { conversationId } : {}),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
      }

      const newConversationId = result.data.conversationId;

      const finalMessages: Message[] = [
        ...updatedMessages,
        {
          role: "model",
          content: result.data.reply,
        },
      ];

      setConversationId(newConversationId);
      setMessages(finalMessages);

      const existingChat = savedChats.find(
        (chat) => chat.conversationId === newConversationId
      );

      const updatedChat: Chat = {
        conversationId: newConversationId,
        title: existingChat?.title || userMessage.slice(0, 35),
        messages: finalMessages,
        updatedAt: Date.now(),
      };

      const updatedChats = [
        updatedChat,
        ...savedChats.filter(
          (chat) => chat.conversationId !== newConversationId
        ),
      ];

      saveChats(updatedChats);
    } catch (error) {
      console.error("API Error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="main">

      {/* SIDEBAR */}
      <aside className={`side ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>

        <div className="sidebar-logo">
          <div className="sidebar-icon">✦</div>

          <h2>
            Sana <span>AI</span>
          </h2>

          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(false)}
            type="button"
          >
            <PanelLeftClose />
          </button>
        </div>

        <button className="chat" onClick={newChat}>
          <Plus size={19} />
          New Chat
        </button>

        <div className="sidebar-menu">
          <div className="menu-item" onClick={newChat}>
            <Home />
            <span>Home</span>
          </div>

          <div className="history-heading">
            <History size={17} />
            <span>Chat History</span>
          </div>

          <div className="history-list">
            {savedChats.map((chat) => (
              <div
                className={`history-item ${
                  conversationId === chat.conversationId ? "active-history" : ""
                }`}
                key={chat.conversationId}
                onClick={() => openChat(chat)}
              >
                <MessageSquare size={16} />

                <span>{chat.title}</span>

                <button
                  className="delete-chat"
                  type="button"
                  title="Delete chat"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteChat(chat.conversationId);
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <div className="menu-item">
            <Info />
            <span>About</span>
          </div>

          <div className="menu-item">
            <Settings />
            <span>Settings</span>
          </div>
        </div>

        <div className="profile-section">
          <div className="profile-icon">SK</div>

          <div className="profile-info">
            <h4>Saniya Khan</h4>
            <p>Free Plan</p>
          </div>

          <Settings className="profile-settings" />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="main-content">

        {/* OPEN SIDEBAR */}
        {!sidebarOpen && (
          <button
            className="open-sidebar-btn"
            onClick={() => setSidebarOpen(true)}
            type="button"
            title="Open Sidebar"
          >
            <PanelLeftOpen />
          </button>
        )}

        {/* HOME SCREEN */}
        {messages.length === 0 ? (
          <div className="welcome-screen">

            <div className="sana-logo">
              <svg viewBox="0 0 100 100" width="65" height="65">
                <defs>
                  <linearGradient id="logoGradient">
                    <stop offset="0%" stopColor="#168aff94" />
                    <stop offset="100%" stopColor="#863bffa1" />
                  </linearGradient>
                </defs>

                <path
                  d="M50 8 C56 38 62 44 92 50 C62 56 56 62 50 92 C44 62 38 56 8 50 C38 44 44 38 50 8Z"
                  fill="url(#logoGradient)"
                  stroke="white"
                  strokeWidth="2"
                />
              </svg>

              <span className="particle particle1">✦</span>
              <span className="particle particle2">✧</span>
              <span className="particle particle3">✦</span>
              <span className="particle particle4">✧</span>
            </div>

            <h1>
              Sana <span className="sana">AI</span>
            </h1>

            <h3>How can I help you today?</h3>

            <p className="ask">Ask me anything...</p>

            <div className="cards">
              <div className="card" onClick={() => setMessage("Give me creative ideas")}>
                <Zap className="card-icon purple" />
                <br />
                Give me ideas
                <p className="text">Be creative</p>
              </div>

              <div className="card" onClick={() => setMessage("Help me write code")}>
                <Code2 className="card-icon blue" />
                <br />
                Write code
                <p className="text">Build something</p>
              </div>

              <div className="card" onClick={() => setMessage("Teach me something new")}>
                <BookOpen className="card-icon pink" />
                <br />
                Learn anything
                <p className="text">Explore more</p>
              </div>

              <div className="card" onClick={() => setMessage("Help me with something")}>
                <Sparkles className="card-icon purple" />
                <br />
                Get help
                <p className="text">I'm here for you</p>
              </div>
            </div>
          </div>
        ) : (
          /* CHAT MESSAGES */
          <div className="messages-container">
            {messages.map((item, index) => (
              <div
                className={`message ${
                  item.role === "user" ? "user-message" : "ai-message"
                }`}
                key={index}
              >
                {item.content}
              </div>
            ))}

            {loading && (
              <div className="message ai-message">
                Sana AI is thinking...
              </div>
            )}
          </div>
        )}

        {/* CHAT INPUT */}
        <div className="chat-input">
          <button className="attach-btn" type="button">
            <Paperclip />
          </button>

          <input
            type="text"
            placeholder="Ask Sana AI anything..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
          />

          <button
            className="send-btn"
            type="button"
            onClick={sendMessage}
            disabled={loading || !message.trim()}
          >
            <Send />
          </button>
        </div>

        <p className="ai">Made with 💜 By Sana AI</p>
      </div>
    </div>
  );
}

export default App;
