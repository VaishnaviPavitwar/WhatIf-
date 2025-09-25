// src/components/ChatMessage.jsx

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, User, Download, Copy, Check } from 'lucide-react';

const createSafeFilename = (scenario) => {
  if (!scenario) return 'timeline.txt';
  return scenario.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, '-').substring(0, 50) + '.txt';
};

const handleDownload = (text, scenario) => {
  const blob = new Blob([text || ''], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = createSafeFilename(scenario);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const ChatMessage = ({ message }) => {
  const [copied, setCopied] = useState(false);
  const isAgent = message.sender === 'agent';
  
  const showActionButtons =
    isAgent &&
    message.text &&
    !message.text.startsWith('Memory cleared') &&
    !message.text.startsWith('Sorry, an error occurred');

  const handleCopy = () => {
    if (!message.text) return;
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    // UPDATED: Added 'animate-slide-in-up' for graceful message entry.
    <div className={`flex items-start gap-4 my-4 animate-slide-in-up ${!isAgent && 'justify-end'}`}>
      {isAgent && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-brand-beige-light/80 border border-black/10">
          <Bot className="text-brand-brown" />
        </div>
      )}
      
      <div className={`relative group w-full max-w-[80%] rounded-xl p-4 ${isAgent ? 'bg-brand-beige-light/70 backdrop-blur-md text-brand-brown-dark border border-black/10' : 'bg-brand-brown text-white'}`}>
        <div className="prose prose-p:my-2 prose-headings:my-3 prose-headings:text-inherit prose-strong:text-inherit prose-invert-when-user max-w-none">
          <ReactMarkdown>{message.text || '...'}</ReactMarkdown>
        </div>
        
        {showActionButtons && (
          <div className="absolute -bottom-4 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleCopy}
              title="Copy"
              className="p-1.5 rounded-full bg-brand-beige-light/80 hover:bg-brand-beige-light backdrop-blur-md border border-black/10"
            >
              {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-brand-brown" />}
            </button>
            <button
              onClick={() => handleDownload(message.text, message.originalQuery)}
              title="Download as .txt"
              className="p-1.5 rounded-full bg-brand-beige-light/80 hover:bg-brand-beige-light backdrop-blur-md border border-black/10"
            >
              <Download className="w-4 h-4 text-brand-brown" />
            </button>
          </div>
        )}
      </div>

      {!isAgent && (
         <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-brand-brown">
          <User className="text-white" />
        </div>
      )}
    </div>
  );
};

export const LoadingMessage = () => (
  <div className="flex items-start gap-4 my-4 animate-slide-in-up">
    {/* UPDATED: Added 'animate-pulse-glow' for the new loading animation. */}
    <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-brand-beige-light/80 border border-black/10 animate-pulse-glow">
      <Bot className="text-brand-brown" />
    </div>
    <div className="w-full max-w-[80%] rounded-xl p-4 bg-brand-beige-light/70 backdrop-blur-md border border-black/10 flex items-center space-x-2">
      <span className="sr-only">Loading...</span>
      <div className="h-2 w-2 bg-brand-brown-light rounded-full animate-bounce [animation-delay:-0.3s]"></div>
      <div className="h-2 w-2 bg-brand-brown-light rounded-full animate-bounce [animation-delay:-0.15s]"></div>
      <div className="h-2 w-2 bg-brand-brown-light rounded-full animate-bounce"></div>
    </div>
  </div>
);