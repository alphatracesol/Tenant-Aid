import React from 'react';
import type { View } from '../types';
import { WorkflowIcon, ChatIcon, ImageIcon, MicIcon, LogoIcon } from './icons';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView }) => {
  const navItems = [
    { id: 'workflow', icon: WorkflowIcon, label: 'Discovery Workflow' },
    { id: 'chat', icon: ChatIcon, label: 'Legal Chatbot' },
    { id: 'image', icon: ImageIcon, label: 'Document Analyzer' },
    { id: 'transcribe', icon: MicIcon, label: 'Audio Transcription' },
  ] as const;

  return (
    <nav className="flex flex-col w-16 md:w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-center md:justify-start md:px-4 h-16 border-b border-slate-200 dark:border-slate-700">
        <LogoIcon className="h-8 w-8 text-primary-600 dark:text-primary-400" />
        <h1 className="hidden md:block ml-2 text-xl font-bold text-primary-600 dark:text-primary-400">
          Tenant Aid
        </h1>
      </div>
      <div className="flex-1 overflow-y-auto">
        <ul className="py-4">
          {navItems.map((item) => (
            <li key={item.id} className="px-3 py-1">
              <button
                onClick={() => setActiveView(item.id)}
                className={`flex items-center w-full p-3 text-sm font-medium rounded-lg transition-colors
                  ${
                    activeView === item.id
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'
                  }
                `}
              >
                <item.icon className="h-6 w-6" />
                <span className="ml-4 hidden md:inline">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default Sidebar;