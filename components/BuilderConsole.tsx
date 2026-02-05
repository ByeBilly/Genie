
import React, { useState, useRef, useEffect } from 'react';

interface BuilderConsoleProps {
  messages: {role: 'user' | 'model', text: string}[];
  onSendCommand: (text: string) => void;
  isProcessing: boolean;
  isLive: boolean;
  onToggleLive: () => void;
}

const BuilderConsole: React.FC<BuilderConsoleProps> = ({ 
  messages, 
  onSendCommand, 
  isProcessing,
  isLive,
  onToggleLive
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendCommand(input);
      setInput('');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-sm text-gray-400 italic text-center py-10">
            Start by typing "Create a landing page" or click the mic for voice control.
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
              msg.role === 'user' 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-gray-200 dark:border-slate-700'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-gray-100 dark:bg-slate-800 rounded-2xl px-4 py-2 flex gap-1">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]" />
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}
      </div>

      {/* Inputs */}
      <div className="p-4 bg-gray-50 dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          {/* Voice Button */}
          <button 
            onClick={onToggleLive}
            className={`relative flex items-center justify-center h-12 w-12 rounded-full transition-all duration-300 ${
              isLive 
              ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]' 
              : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg'
            }`}
          >
            {isLive && <div className="pulse-ring" />}
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isLive ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              )}
            </svg>
          </button>

          <form onSubmit={handleSubmit} className="flex-1 relative">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isLive ? "Live Session Active..." : "Describe a component..."}
              disabled={isLive || isProcessing}
              className="w-full h-12 pl-4 pr-12 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            />
            <button 
              type="submit"
              disabled={!input.trim() || isLive || isProcessing}
              className="absolute right-2 top-2 h-8 w-8 flex items-center justify-center rounded-lg bg-blue-500 text-white disabled:bg-gray-300 dark:disabled:bg-slate-700 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </button>
          </form>
        </div>
        {isLive && (
          <p className="text-[10px] text-center mt-2 text-red-500 font-bold uppercase tracking-widest animate-pulse">
            Live Voice Active - Speak now
          </p>
        )}
      </div>
    </div>
  );
};

export default BuilderConsole;
