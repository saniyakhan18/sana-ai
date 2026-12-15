import { useEffect, useRef, useState, type ChangeEvent } from "react";
import "./App.css";

import {
  Zap, Code2, BookOpen, Sparkles, Send,
  PanelLeftClose, PanelLeftOpen, Home, History,
  Info, Settings, Plus, MessageSquare, Trash2,
  Mic, ImagePlus, X, Copy, ClipboardPaste,
  Volume2, Moon, Sun, Languages
} from "lucide-react";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: any) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [inputNotice, setInputNotice] = useState("");

  const [activePage, setActivePage] = useState<"home" | "settings">("home");

  const [theme, setTheme] = useState(
    () => localStorage.getItem("sana-theme") || "dark"
  );

  const [voiceEnabled, setVoiceEnabled] = useState(
    () => localStorage.getItem("sana-voice") === "true"
  );

  const [voiceLanguage, setVoiceLanguage] = useState(
    () => localStorage.getItem("sana-voice-language") || "hi-IN"
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    localStorage.setItem("sana-theme", theme);
    document.documentElement.dataset.sanaTheme = theme;
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("sana-voice", String(voiceEnabled));
  }, [voiceEnabled]);

  useEffect(() => {
    localStorage.setItem("sana-voice-language", voiceLanguage);
  }, [voiceLanguage]);

  const saveChats = (chats: Chat[]) => {
    setSavedChats(chats);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  };

  const newChat = () => {
    setActivePage("home");
    setConversationId(null);
    setMessages([]);
    setMessage("");
    setSelectedFile(null);
    setPreviewUrl(null);
    setInputNotice("");
  };

  const openChat = (chat: Chat) => {
    setActivePage("home");
    setConversationId(chat.conversationId);
    setMessages(chat.messages);
    setMessage("");
    setSelectedFile(null);
    setPreviewUrl(null);
    setInputNotice("");
  };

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

  // Gallery
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setInputNotice("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setInputNotice(
      "Image selected. Backend image support is required to send it to AI."
    );
  };

  const removeSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setInputNotice("");
  };

  // Paste
  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();

      if (text) setMessage((current) => current + text);

      setInputNotice(text ? "Text pasted." : "Clipboard is empty.");
    } catch {
      setInputNotice("Use Ctrl + V to paste your text.");
    }
  };

  // Copy AI response
  const copyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setInputNotice("AI reply copied.");
    } catch {
      setInputNotice("Could not copy automatically.");
    }
  };

  // AI Voice Response
  const speakText = (text: string) => {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = voiceLanguage;
    speech.rate = 1;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
  };

  // Voice typing
  const toggleVoiceInput = () => {
    const speechWindow = window as SpeechWindow;

    const SpeechRecognitionClass =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setInputNotice("Voice typing is not supported. Try Chrome.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognitionClass();

    recognition.lang = voiceLanguage;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0]?.transcript ?? "")
        .join("");

      setMessage(transcript);
    };

    recognition.onend = () => setListening(false);

    recognition.onerror = () => {
      setListening(false);
      setInputNotice("Voice typing stopped. Please try again.");
    };

    recognitionRef.current = recognition;
    recognition.start();

    setListening(true);
    setInputNotice("Listening... speak now.");
  };

  // Send message
  const sendMessage = async () => {
    if (loading) return;

    if (selectedFile) {
      setInputNotice(
        "Your backend currently supports text only. Image sending needs backend support."
      );
      return;
    }

    if (!message.trim()) return;

    const userMessage = message.trim();

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content: userMessage }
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
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: userMessage,
            ...(conversationId ? { conversationId } : {})
          })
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
          content: result.data.reply
        }
      ];

      setConversationId(newConversationId);
      setMessages(finalMessages);

      speakText(result.data.reply);

      const existingChat = savedChats.find(
        (chat) => chat.conversationId === newConversationId
      );

      const updatedChat: Chat = {
        conversationId: newConversationId,
        title: existingChat?.title || userMessage.slice(0, 35),
        messages: finalMessages,
        updatedAt: Date.now()
      };

      const updatedChats = [
        updatedChat,
        ...savedChats.filter(
          (chat) => chat.conversationId !== newConversationId
        )
      ];

      saveChats(updatedChats);

    } catch (error) {
      console.error("API Error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: "Sorry, something went wrong. Please try again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`main ${theme}-theme`}>

      {/* SIDEBAR */}
      <aside className={`side ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>

        <div className="sidebar-logo">
          <div className="sidebar-icon">✦</div>
          <h2>Sana <span>AI</span></h2>

          <button
            className="sidebar-toggle"
            type="button"
            onClick={() => setSidebarOpen(false)}
          >
            <PanelLeftClose />
          </button>
        </div>

        <button className="chat" onClick={newChat} type="button">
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
                  conversationId === chat.conversationId
                    ? "active-history"
                    : ""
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

          <div
            className={`menu-item ${
              activePage === "settings" ? "active-menu" : ""
            }`}
            onClick={() => setActivePage("settings")}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter") setActivePage("settings");
            }}
          >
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

        {!sidebarOpen && (
          <button
            className="open-sidebar-btn"
            onClick={() => setSidebarOpen(true)}
            type="button"
          >
            <PanelLeftOpen />
          </button>
        )}

        {/* SETTINGS PAGE */}
        {activePage === "settings" ? (

          <div className="settings-page">

            <div className="settings-header">
              <h1>Settings</h1>
              <p>Customize your Sana AI experience.</p>
            </div>

            {/* APPEARANCE */}
            <section className="settings-card">
              <div className="settings-title">
                <Sun size={22} />
                <div>
                  <h3>Appearance</h3>
                  <p>Choose your preferred theme.</p>
                </div>
              </div>

              <div className="theme-options">
                <button
                  type="button"
                  className={`theme-option ${
                    theme === "dark" ? "selected" : ""
                  }`}
                  onClick={() => setTheme("dark")}
                >
                  <Moon size={19} />
                  Dark Mode
                </button>

                <button
                  type="button"
                  className={`theme-option ${
                    theme === "light" ? "selected" : ""
                  }`}
                  onClick={() => setTheme("light")}
                >
                  <Sun size={19} />
                  Light Mode
                </button>
              </div>
            </section>

            {/* VOICE RESPONSE */}
            <section className="settings-card">
              <div className="settings-title">
                <Volume2 size={22} />
                <div>
                  <h3>Voice Response</h3>
                  <p>Let Sana AI speak its replies.</p>
                </div>
              </div>

              <label className="settings-switch">
                <span>
                  {voiceEnabled ? "Voice ON" : "Voice OFF"}
                </span>

                <input
                  type="checkbox"
                  checked={voiceEnabled}
                  onChange={(event) =>
                    setVoiceEnabled(event.target.checked)
                  }
                />

                <span className="switch-slider" />
              </label>

              {voiceEnabled && (
                <button
                  className="test-voice-btn"
                  type="button"
                  onClick={() =>
                    speakText("Hello! Welcome to Sana AI.")
                  }
                >
                  <Volume2 size={17} />
                  Test Voice
                </button>
              )}
            </section>

            {/* LANGUAGE */}
            <section className="settings-card">
              <div className="settings-title">
                <Languages size={22} />
                <div>
                  <h3>Voice Language</h3>
                  <p>Choose voice typing and response language.</p>
                </div>
              </div>

              <select
                className="language-select"
                value={voiceLanguage}
                onChange={(event) =>
                  setVoiceLanguage(event.target.value)
                }
              >
                <option value="hi-IN">Hindi</option>
                <option value="en-IN">English (India)</option>
                <option value="ur-PK">Urdu</option>
              </select>
            </section>

            {/* VOICE TYPING */}
            <section className="settings-card">
              <div className="settings-title">
                <Mic size={22} />
                <div>
                  <h3>Voice Typing</h3>
                  <p>
                    Use the microphone button in chat to speak instead of typing.
                  </p>
                </div>
              </div>

              <button
                className="test-voice-btn"
                type="button"
                onClick={() => {
                  setActivePage("home");
                  setInputNotice(
                    "Click the microphone to start voice typing."
                  );
                }}
              >
                <Mic size={17} />
                Try Voice Typing
              </button>
            </section>

            <p className="settings-footer">
              Made with 💜 By Sana AI
            </p>

          </div>

        ) : messages.length === 0 ? (

          /* HOME SCREEN */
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
                <span>{item.content}</span>

                {item.role === "model" && (
                  <button
                    className="copy-message-btn"
                    type="button"
                    title="Copy AI reply"
                    onClick={() => copyMessage(item.content)}
                  >
                    <Copy size={15} />
                    <span>Copy</span>
                  </button>
                )}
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
        {activePage !== "settings" && (
          <div className="chat-composer">

            {previewUrl && (
              <div className="attachment-preview">
                <img src={previewUrl} alt="Selected image preview" />

                <button
                  type="button"
                  onClick={removeSelectedFile}
                  title="Remove image"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <div className="chat-input">

              <input
                ref={fileInputRef}
                className="hidden-file-input"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
              />

              <button
                className="attach-btn"
                type="button"
                title="Choose image from gallery"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus />
              </button>

              <button
                className="attach-btn paste-btn"
                type="button"
                title="Paste copied text"
                onClick={pasteFromClipboard}
              >
                <ClipboardPaste />
              </button>

              <input
                type="text"
                placeholder="Ask Sana AI anything..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") sendMessage();
                }}
              />

              <button
                className={`voice-btn ${
                  listening ? "voice-active" : ""
                }`}
                type="button"
                title="Speak to type"
                onClick={toggleVoiceInput}
              >
                <Mic />
              </button>

              <button
                className="send-btn"
                type="button"
                onClick={sendMessage}
                disabled={loading || (!message.trim() && !selectedFile)}
                title="Send message"
              >
                <Send />
              </button>

            </div>

            {inputNotice && (
              <p className="input-notice">{inputNotice}</p>
            )}

          </div>
        )}

        {activePage !== "settings" && (
          <p className="ai">Made with 💜 By Sana AI</p>
        )}

      </div>
    </div>
  );
}

export default App;