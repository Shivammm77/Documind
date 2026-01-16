// src/components/ChatWindow.jsx
// src/components/ChatWindow.jsx
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User } from 'lucide-react';

const ChatWindow = ({ messages, onSend, isLoading }) => {
  return (
    <div className="flex flex-col h-[600px] w-full max-w-4xl bg-white rounded-2xl shadow-xl border border-blue-100 overflow-hidden">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
        <AnimatePresence>
          {messages.map((msg, i) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] p-4 rounded-2xl flex items-start gap-3 ${
                msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-800 shadow-sm border border-blue-50 rounded-tl-none'
              }`}>
                {msg.role === 'bot' && <Bot size={20} className="mt-1" />}
                <p className="text-sm leading-relaxed">{msg.text}</p>
                {msg.role === 'user' && <User size={20} className="mt-1" />}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-blue-50">
        <div className="flex items-center gap-2 bg-blue-50 rounded-full px-4 py-2 focus-within:ring-2 ring-blue-400 transition-all">
          <input 
            type="text" 
            placeholder="Ask DocuMind anything..."
            className="bg-transparent border-none focus:outline-none flex-1 text-slate-700"
            onKeyDown={(e) => e.key === 'Enter' && onSend(e.target.value)}
          />
          <button className="p-2 bg-blue-600 rounded-full text-white hover:bg-blue-700 transition-colors">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
export default ChatWindow
