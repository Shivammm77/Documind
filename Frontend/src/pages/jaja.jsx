import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import {
  Bot,
  FileText,
  Plus,
  Trash2,
  Send
} from "lucide-react";

const API_BASE = "http://localhost:8000";

export default function DocuMind() {
  const [isLoggedIn, setIsLoggedIn] = useState(false); // ✅ ADDED
  const [files, setFiles] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [chat, setChat] = useState([]);
  const [input, setInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, isTyping]);

  /* ---------- LOGIN ---------- */
  if (!isLoggedIn) {
    return <LoginView onLogin={() => setIsLoggedIn(true)} />;
  }

  /* -------- FILE UPLOAD (MAX 3) -------- */

 const handleFileChange = (e) => {
  const selectedFiles = Array.from(e.target.files);

  // 1. Allow only PDFs
  const pdfFiles = selectedFiles.filter(
    file => file.type === "application/pdf"
  );

  if (pdfFiles.length !== selectedFiles.length) {
    alert("Only PDF files are supported.");
    return;
  }

  // 2. Enforce max 3 files TOTAL
  if (files.length + pdfFiles.length > 3) {
    alert("You can upload a maximum of 3 PDF files.");
    return;
  }

  // 3. Add to existing list (NOT overwrite)
  setFiles(prev => [...prev, ...pdfFiles]);

  // Reset session when files change
  setSessionId(null);
  setChat([]);
};


  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setSessionId(null);
    setChat([]);
  };

const processFiles = async () => {
  if (files.length === 0) return;

  setIsUploading(true);
  const formData = new FormData();

  files.forEach(file => {
    formData.append("file", file);
  });

  try {
    const res = await axios.post(`${API_BASE}/upload_doc`, formData);
    setSessionId(res.data.session_id);
    setChat([
      { role: "bot", text: "Your documents are ready. Ask me anything." }
    ]);
  } catch (err) {
    alert("Upload failed. Check backend.");
  } finally {
    setIsUploading(false);
  }
};


  /* -------- CHAT -------- */

  const handleSend = async () => {
    if (!input.trim() || !sessionId) return;

    const text = input;
    setChat(prev => [...prev, { role: "user", text }]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await axios.post(`${API_BASE}/ask?session_id=${sessionId}`, {
        query: text
      });
      setChat(prev => [...prev, { role: "bot", text: res.data.answer }]);
    } catch {
      setChat(prev => [...prev, { role: "bot", text: "AI error occurred." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const startNewChat = () => {
    setChat([]);
    setSessionId(null);
  };

  return (
    <div className="flex h-screen bg-black text-white">
      {/* SIDEBAR */}
      <aside className="w-72 bg-[#0b0b0b] border-r border-white/10 flex flex-col p-4">
        <div className="flex items-center justify-between mb-6">
          <Bot size={24} />
          {sessionId && (
            <span className="text-xs text-slate-400">
              Session: {sessionId.slice(0, 8)}
            </span>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer bg-[#111] px-3 py-2 rounded-lg mb-4">
          <Plus size={16} /> Upload PDFs (max 3)
          <input type="file" accept=".pdf" multiple hidden onChange={handleFileChange} />
        </label>

        <div className="space-y-2 mb-4">
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-between text-sm bg-[#111] px-3 py-2 rounded">
              <span className="truncate">{f.name}</span>
              <Trash2 size={14} className="cursor-pointer text-red-400" onClick={() => removeFile(i)} />
            </div>
          ))}
        </div>

        {files.length > 0 && !sessionId && (
          <button onClick={processFiles} className="bg-white text-black py-2 rounded-lg font-medium mb-6">
            {isUploading ? "Indexing..." : "Start Chat"}
          </button>
        )}

        <div className="mt-auto">
          <h4 className="text-xs uppercase text-slate-400 mb-2">Chat History</h4>
          <button onClick={startNewChat} className="w-full text-sm bg-[#111] py-2 rounded-lg">
            New Chat
          </button>
        </div>
      </aside>

      {/* MAIN CHAT */}
      <main className="flex-1 flex flex-col items-center">
        <div className="pt-10 text-center">
          <h1 className="text-2xl font-semibold">Welcome Nerd</h1>
          <p className="text-sm text-slate-400 mt-1">
            Ask questions across your PDFs
          </p>
        </div>

        <div className="flex-1 w-full max-w-3xl px-6 pt-8 overflow-y-auto">
          {chat.map((m, i) => (
            <div key={i} className="mb-6">
              <div className={`text-sm ${m.role === "user" ? "text-white" : "text-slate-400"}`}>
                {m.text}
              </div>
            </div>
          ))}

          {isTyping && <div className="text-slate-500 text-sm">Thinking…</div>}
          <div ref={chatEndRef} />
        </div>

        <div className="w-full max-w-3xl px-6 pb-8">
          <div className="flex items-center bg-[#111] border border-white/10 rounded-xl px-4 py-3">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSend()}
              placeholder="Ask anything from your documents..."
              className="flex-1 bg-transparent outline-none text-sm"
            />
            <button onClick={handleSend}>
              <Send size={18} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}



function LoginView({ onLogin }) {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-black text-white">

      {/* Base gradient background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(120,160,255,0.18),transparent_55%)]" />

      {/* Soft right-side light bloom */}
      <div className="absolute right-[-20%] top-[-10%] w-[70%] h-[70%] bg-gradient-to-bl from-blue-200/30 via-blue-400/10 to-transparent blur-3xl" />

      {/* Subtle grid texture */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px] opacity-30" />

      {/* Floating vertical light streaks */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2 }}
        className="absolute inset-0 pointer-events-none"
      >
        {[1, 2, 3].map((i) => (
          <motion.div
            key={i}
            animate={{ y: ["-10%", "110%"] }}
            transition={{
              repeat: Infinity,
              duration: 10 + i * 4,
              delay: i * 1.5,
              ease: "linear",
            }}
            className="absolute left-1/2 w-px h-40 bg-gradient-to-b from-transparent via-blue-300/40 to-transparent"
            style={{ marginLeft: `${i * 40}px` }}
          />
        ))}
      </motion.div>

      {/* Main content */}
      <div className="relative z-10 h-full flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-3xl text-center"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-slate-300 mb-6">
            <Bot size={14} className="text-blue-400" />
            AI-Powered Document Intelligence
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Chat with Your Files.
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-blue-200 bg-clip-text text-transparent">
              Instantly.
            </span>
          </h1>

          {/* Sub-tagline (your requested text) */}
          <p className="mt-6 text-lg text-slate-300 max-w-xl mx-auto">
            Get answers from your files in seconds. Upload PDFs and let DocuMind
            surface insights with precision and speed.
          </p>

          {/* CTA */}
          <div className="mt-10 flex justify-center gap-4">
            <button
              onClick={onLogin}
              className="px-8 py-4 rounded-full bg-white text-black font-semibold
                         hover:bg-blue-500 hover:text-white transition-all shadow-xl"
            >
              Open Dashboard
            </button>

            <button
              className="px-8 py-4 rounded-full border border-white/20 text-white
                         hover:border-blue-400 hover:text-blue-400 transition-all"
            >
              Learn More
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}