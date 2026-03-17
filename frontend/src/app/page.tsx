"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, Send, Bot, User, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "你好！我已經準備好為您解答。請先上傳 PDF 文件，再開始詢問問題。" }
  ]);
  const [input, setInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const onDrop = async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    
    setIsUploading(true);
    setUploadStatus("idle");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:8000/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        setUploadStatus("success");
      } else {
        setUploadStatus("error");
        console.error("Upload error:", data);
      }
    } catch (error) {
      setUploadStatus("error");
      console.error("Network error during upload:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const sendMessage = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: userMsg }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.answer }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "抱歉，伺服器發生錯誤：" + (data.detail || "未知錯誤") }
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "抱歉，連線至伺服器失敗。請檢查您的後端服務是否已啟動。" }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      sendMessage();
    }
  };

  return (
    <main className="min-h-screen p-4 md:p-8 flex flex-col items-center">
      {/* Header Container */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-5xl mb-8 flex flex-col md:flex-row gap-6 justify-between items-center"
      >
        <div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-300">
            RAG Assistant
          </h1>
          <p className="text-sm md:text-base text-gray-400 mt-2">
            上傳並與您的 PDF 文件進行智慧對話
          </p>
        </div>
      </motion.div>

      {/* Main Grid: split between Upload and Chat on desktop */}
      <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-6 flex-1 h-[80vh] min-h-[600px]">
        
        {/* Left Col: Upload Zone */}
        <motion.div 
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="lg:w-1/3 flex flex-col gap-4"
        >
          <div 
            {...getRootProps()} 
            className={`
              flex flex-col items-center justify-center p-8 text-center rounded-2xl border-2 border-dashed
              transition-all duration-300 cursor-pointer h-full bg-surface/50 backdrop-blur-xl shrink-0 min-h-[250px]
              ${isDragActive ? "border-primary bg-primary/10 shadow-[0_0_30px_rgba(59,130,246,0.3)]" : "border-border hover:border-primary/50 hover:bg-surface"}
            `}
          >
            <input {...getInputProps()} />
            
            <AnimatePresence mode="wait">
              {isUploading ? (
                <motion.div key="uploading" initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} className="flex flex-col items-center">
                  <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
                  <p className="text-sm font-medium">正在處理與向量化文件...</p>
                </motion.div>
              ) : uploadStatus === "success" ? (
                <motion.div key="success" initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} className="flex flex-col items-center">
                  <CheckCircle className="w-12 h-12 text-emerald-500 mb-4" />
                  <p className="text-sm font-medium text-emerald-500">文件上傳與分析成功！</p>
                  <p className="text-xs text-gray-400 mt-2">點擊或拖放以替換文件</p>
                </motion.div>
              ) : uploadStatus === "error" ? (
                <motion.div key="error" initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} className="flex flex-col items-center">
                  <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                  <p className="text-sm font-medium text-red-500">上傳處理失敗，請稍後再試</p>
                  <p className="text-xs text-gray-400 mt-2">點擊或拖放以重試</p>
                </motion.div>
              ) : (
                <motion.div key="idle" initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} className="flex flex-col items-center">
                  <UploadCloud className={`w-12 h-12 mb-4 transition-colors ${isDragActive ? "text-primary" : "text-gray-400"}`} />
                  <p className="text-sm font-medium">點擊此處或拖放 PDF 文件</p>
                  <p className="text-xs text-gray-500 mt-2">僅支援 .pdf 檔案</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Right Col: Chat Zone */}
        <motion.div 
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="lg:w-2/3 flex flex-col rounded-2xl border border-border bg-surface/80 backdrop-blur-xl overflow-hidden shadow-2xl relative"
        >
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <AnimatePresence>
              {messages.map((msg, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-start gap-4 ${msg.role === "assistant" ? "flex-row" : "flex-row-reverse"}`}
                >
                  <div className={`p-2 rounded-full flex-shrink-0 ${msg.role === "assistant" ? "bg-primary/20 text-primary" : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200"}`}>
                    {msg.role === "assistant" ? <Bot size={20} /> : <User size={20} />}
                  </div>
                  <div className={`
                    max-w-[80%] rounded-2xl px-5 py-3 shadow-sm text-sm leading-relaxed whitespace-pre-wrap
                    ${msg.role === "assistant" 
                      ? "bg-surface border border-border text-foreground rounded-tl-none" 
                      : "bg-primary text-primary-foreground rounded-tr-none"}
                  `}>
                    {msg.content}
                  </div>
                </motion.div>
              ))}
              {isTyping && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-start gap-4"
                >
                  <div className="p-2 rounded-full flex-shrink-0 bg-primary/20 text-primary">
                    <Bot size={20} />
                  </div>
                  <div className="bg-surface border border-border rounded-2xl rounded-tl-none px-5 py-3 shadow-sm flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-border bg-surface/50 backdrop-blur-md">
            <div className="relative flex items-center">
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="詢問有關此 PDF 的資訊..."
                className="w-full pl-6 pr-14 py-4 bg-background/50 border border-border focus:border-primary/50 rounded-full focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all text-sm"
              />
              <button 
                onClick={sendMessage}
                disabled={!input.trim() || isTyping}
                className="absolute right-2 p-3 bg-primary text-primary-foreground rounded-full hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-primary/25"
              >
                <Send size={18} className={isTyping ? "opacity-50" : ""} />
              </button>
            </div>
            <p className="text-[10px] text-gray-400 text-center mt-3">AI 產生的內容可能不完整，請確認資料來源。</p>
          </div>
        </motion.div>

      </div>
    </main>
  );
}
