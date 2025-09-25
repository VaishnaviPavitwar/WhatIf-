// src/App.jsx

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { SendHorizonal, RotateCcw } from 'lucide-react';
import { HistorySidebar } from './components/HistorySidebar';
import { ChatMessage, LoadingMessage } from './components/ChatMessage';

function App() {
  const [userInput, setUserInput] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'agent',
      text: 'Ask a "what if" question to start a new simulation, or ask a follow-up about the current timeline.'
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/simulations');
      setHistory(response.data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  };

  const handleSubmit = async (event, textOverride, isRegenerating = false) => {
    event?.preventDefault();
    const currentInput = textOverride || userInput;
    if (!currentInput.trim() || isLoading) return;

    setIsLoading(true);
    setUserInput('');
    
    const newMessages = isRegenerating 
      ? [...messages, { sender: 'agent', text: '', originalQuery: currentInput }]
      : [...messages, { sender: 'user', text: currentInput }, { sender: 'agent', text: '', originalQuery: currentInput }];
    
    setMessages(newMessages);

    try {
      const response = await fetch('http://127.0.0.1:8000/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: currentInput }),
      });

      if (!response.body) throw new Error("No response body.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let responseEnded = false; 
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        responseEnded = true;
        const chunk = decoder.decode(value, { stream: true });
        setMessages(prev => {
          const lastMsgIndex = prev.length - 1;
          const updatedMessages = [...prev];
          updatedMessages[lastMsgIndex].text += chunk;
          return updatedMessages;
        });
      }

      if (!responseEnded) {
          throw new Error("Stream ended without data.");
      }

      if (currentInput.toLowerCase().includes('what if')) {
        fetchHistory();
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1].text = 'Sorry, an error occurred. Please try again.';
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewConversation = async () => {
    try {
      await axios.post('http://127.0.0.1:8000/reset');
      setMessages([{ sender: 'agent', text: 'Memory cleared. Ask a new "what if" question to begin.' }]);
    } catch (err) {
      console.error(err);
    }
  };
  
  const loadSimulationFromHistory = async (sim) => {
    await handleNewConversation();
    setMessages([
      { sender: 'user', text: sim.scenario },
      { sender: 'agent', text: sim.timeline || '', originalQuery: sim.scenario }
    ]);
  };

  const handleRegenerate = async () => {
    const lastUserMessage = [...messages].reverse().find(m => m.sender === 'user');
    if (!lastUserMessage || isLoading) return;

    setMessages(prev => prev.slice(0, -1));
    await handleSubmit(null, lastUserMessage.text, true);
  };

  const showRegenerateButton = !isLoading && messages.length > 1 && messages[messages.length - 1].sender === 'agent';

  return (
    // UPDATED: Added 'noise-texture' class to activate the global overlay
    <div className="flex h-screen font-sans text-brand-brown-dark noise-texture">
      <HistorySidebar
        history={history}
        onLoadSimulation={loadSimulationFromHistory}
        onNewConversation={handleNewConversation}
      />
      <main className="flex-1 flex flex-col h-screen">
        <header className="p-4 border-b border-black/10 bg-brand-beige-light/50 backdrop-blur-lg">
          <h1 className="text-xl font-bold text-brand-brown-dark">What if? A Conversational Timeline Simulator</h1>
        </header>
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto">
            {messages.map((msg, index) => <ChatMessage key={index} message={msg} />)}
            {isLoading && messages[messages.length-1].sender === 'user' && <LoadingMessage />}
            <div ref={chatEndRef} />
          </div>
          
          {showRegenerateButton && (
            <div className="max-w-4xl mx-auto text-center mt-4">
              <button
                onClick={handleRegenerate}
                className="text-sm py-2 px-3 rounded-lg bg-brand-beige-light/70 hover:bg-brand-beige-light backdrop-blur-md transition-colors flex items-center gap-2 mx-auto border border-black/10"
              >
                <RotateCcw className="w-4 h-4" />
                Regenerate Response
              </button>
            </div>
          )}
        </div>

        <div className="p-6 bg-brand-beige-light/50 backdrop-blur-lg border-t border-black/10">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto flex items-center gap-4">
            
            {/* UPDATED: "Aurora" input field. A wrapper div creates the animated gradient border on focus. */}
            <div className="relative w-full group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-brown-light via-brand-beige-dark to-brand-brown-light rounded-lg blur opacity-0 group-focus-within:opacity-100 group-focus-within:animate-aurora transition-opacity duration-500 bg-[400%_400%]" />
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="What if the Library of Alexandria never burned?"
                disabled={isLoading}
                className="relative w-full p-3 bg-brand-beige-light/80 text-brand-brown-dark placeholder:text-brand-brown-light rounded-lg focus:outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !userInput.trim()}
              className="bg-brand-brown text-white p-3 rounded-lg disabled:bg-brand-brown-light disabled:cursor-not-allowed hover:bg-brand-brown-dark transition-colors"
            >
              <SendHorizonal />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default App;