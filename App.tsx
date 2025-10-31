
import React, { useState } from 'react';
import type { View } from './types';
import Sidebar from './components/Sidebar';
import DiscoveryWorkflow from './components/DiscoveryWorkflow';
import Chatbot from './components/Chatbot';
import ImageAnalyzer from './components/ImageAnalyzer';
import AudioTranscriber from './components/AudioTranscriber';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<View>('workflow');

  const renderContent = () => {
    switch (activeView) {
      case 'workflow':
        return <DiscoveryWorkflow />;
      case 'chat':
        return <Chatbot />;
      case 'image':
        return <ImageAnalyzer />;
      case 'transcribe':
        return <AudioTranscriber />;
      default:
        return <DiscoveryWorkflow />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans">
      <Sidebar activeView={activeView} setActiveView={setActiveView} />
      <main className="flex-1 flex flex-col h-screen">
        <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
