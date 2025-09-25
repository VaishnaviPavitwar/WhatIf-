// src/components/HistorySidebar.jsx

import { BookCopy } from 'lucide-react';

export const HistorySidebar = ({ history, onLoadSimulation, onNewConversation }) => {
  return (
    // UPDATED: Main aside element with beige-tinted glassmorphism
    <aside className="w-72 bg-brand-beige-light/30 backdrop-blur-xl p-4 flex flex-col border-r border-black/10">
      <h2 className="text-lg font-semibold text-brand-brown-dark mb-4">Saved Timelines</h2>

      <div className="flex-grow overflow-y-auto space-y-2 pr-2">
        {history && history.length > 0 ? (
          history.map((sim) => (
            <div
              key={sim.id}
              onClick={() => onLoadSimulation(sim)}
              // UPDATED: Refined hover effect for a more premium feel
              className="p-3 bg-black/5 hover:bg-black/10 border border-transparent rounded-lg cursor-pointer transition-all duration-300"
              title={sim.scenario}
            >
              <p className="text-sm text-brand-brown-dark truncate">{sim.scenario}</p>
            </div>
          ))
        ) : (
          <div className="text-center text-brand-brown-light mt-8">
            <BookCopy className="mx-auto h-8 w-8 mb-2" />
            <p>Your saved simulations will appear here.</p>
          </div>
        )}
      </div>

      <button
        onClick={onNewConversation}
        className="mt-4 w-full bg-brand-brown hover:bg-brand-brown-dark text-white font-bold py-2 px-4 rounded-lg transition-colors"
      >
        New Conversation
      </button>
    </aside>
  );
};