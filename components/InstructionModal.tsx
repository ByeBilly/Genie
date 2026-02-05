
import React from 'react';

interface InstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const InstructionModal: React.FC<InstructionModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b dark:border-slate-700 flex justify-between items-center bg-blue-500 text-white">
          <h2 className="text-2xl font-bold">How to use GenieApp</h2>
          <button onClick={onClose} className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-8 overflow-y-auto space-y-6">
          <section>
            <h3 className="text-lg font-bold text-blue-500 mb-2">1. Voice & Text Control</h3>
            <p className="text-gray-600 dark:text-slate-300">
              Click the <span className="text-blue-500 font-bold">blue microphone</span> to start a live session. You can speak naturally. Or, type your commands in the text box.
            </p>
          </section>

          <section>
            <h3 className="text-lg font-bold text-blue-500 mb-2">2. Example Commands</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-600 dark:text-slate-300">
              <li>"Create a large red button that says 'Order Now'"</li>
              <li>"Add a text block with a title and some description"</li>
              <li>"Add an input field for email addresses"</li>
              <li>"Make the background dark mode"</li>
              <li>"Add a graphic of a futuristic city"</li>
              <li>"Show me the instructions" or "Download my app"</li>
            </ul>
          </section>

          <section>
            <h3 className="text-lg font-bold text-blue-500 mb-2">3. Interactive Components</h3>
            <p className="text-gray-600 dark:text-slate-300">
              You can ask for specific actions. For example: "Make a button that triggers a counter" or "Make a button that alerts 'Success!'".
            </p>
          </section>

          <section>
            <h3 className="text-lg font-bold text-blue-500 mb-2">4. Exporting</h3>
            <p className="text-gray-600 dark:text-slate-300">
              Once your app is ready, click the <span className="font-bold">Download</span> button in the header. It will generate a standalone HTML file you can host anywhere!
            </p>
          </section>
        </div>
        
        <div className="p-6 border-t dark:border-slate-700 flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-all shadow-lg"
          >
            Got it, let's build!
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstructionModal;
