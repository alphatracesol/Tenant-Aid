import React, { useState, useRef, useEffect } from 'react';
import type { Message } from '../types';
import { generateChatResponse, generateSpeech } from '../services/geminiService';
import Button from './common/Button';
import { SendIcon, VolumeIcon } from './icons';

const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
        const savedMessages = localStorage.getItem('chatHistory');
        return savedMessages ? JSON.parse(savedMessages) : [];
    } catch (error) {
        console.error("Failed to parse chat history from localStorage", error);
        return [];
    }
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);
  
  useEffect(() => {
    try {
        localStorage.setItem('chatHistory', JSON.stringify(messages));
    } catch (error) {
        console.error("Failed to save chat history to localStorage", error);
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: 'user', text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const history = messages.map(msg => ({
          role: msg.role,
          parts: [{text: msg.text}]
      }));
      const responseText = await generateChatResponse(input, history);
      const modelMessage: Message = { role: 'model', text: responseText };
      setMessages((prev) => [...prev, modelMessage]);
    } catch (error) {
      console.error('Error getting response from Gemini:', error);
      const errorMessage: Message = { role: 'model', text: 'Sorry, I encountered an error. Please try again.' };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl shadow-2xl rounded-xl border border-white/20 dark:border-slate-700/50">
      <div className="p-4 border-b border-slate-200/50 dark:border-slate-700/50">
        <h1 className="text-xl font-semibold">Legal Chatbot</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Ask questions about California tenant law. (AI-generated, for informational purposes only)</p>
      </div>
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-lg p-3 rounded-lg shadow-md ${msg.role === 'user' ? 'bg-primary-500 text-white' : 'bg-slate-200/80 dark:bg-slate-700/80'}`}>
                <p className="text-sm">{msg.text}</p>
              </div>
              {msg.role === 'model' && (
                <button onClick={() => generateSpeech(msg.text)} className="p-1 text-slate-400 hover:text-primary-500 transition-colors" title="Read aloud">
                  <VolumeIcon className="w-5 h-5"/>
                </button>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-lg p-3 rounded-lg bg-slate-200/80 dark:bg-slate-700/80">
                <div className="flex items-center space-x-2">
                    <span className="h-2 w-2 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="h-2 w-2 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="h-2 w-2 bg-slate-500 rounded-full animate-bounce"></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <div className="p-4 border-t border-slate-200/50 dark:border-slate-700/50">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSend()}
            placeholder="Type your message..."
            className="flex-1 p-2 bg-white/70 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-primary-500 focus:outline-none"
            disabled={isLoading}
          />
          <Button onClick={handleSend} isLoading={isLoading} disabled={!input.trim()}>
            <SendIcon className="w-5 h-5"/>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;