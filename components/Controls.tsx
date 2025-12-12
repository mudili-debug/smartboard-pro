import React, { useState } from 'react';
import { Icons } from './Icon.tsx';
import { DrawingSettings, ToolType } from '../types';

interface ControlsProps {
  settings: DrawingSettings;
  onUpdateSettings: (newSettings: Partial<DrawingSettings>) => void;
  onClearPage: () => void;
}

const COLORS = [
  '#000000', // Black
  '#EF4444', // Red
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Yellow
];

const Controls: React.FC<ControlsProps> = ({ settings, onUpdateSettings, onClearPage }) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOpen = () => setIsOpen(!isOpen);

  // Helper to update specific setting
  const update = (key: keyof DrawingSettings, value: any) => {
    onUpdateSettings({ [key]: value });
  };

  return (
    <div className="fixed bottom-6 left-6 flex flex-col items-start z-50">
      {/* Floating Toolbar Panel */}
      <div 
        className={`
          flex flex-col gap-4 mb-4 bg-white rounded-2xl shadow-xl p-4 transition-all duration-300 origin-bottom-left border border-gray-200
          ${isOpen ? 'scale-100 opacity-100 translate-y-0' : 'scale-0 opacity-0 translate-y-10 pointer-events-none'}
        `}
      >
        {/* Tools Section */}
        <div className="flex flex-col gap-2 border-b border-gray-100 pb-2">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tools</span>
          <div className="flex gap-2">
            <button
              onClick={() => update('tool', ToolType.PEN)}
              className={`p-3 rounded-xl transition-colors ${settings.tool === ToolType.PEN ? 'bg-blue-100 text-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
              title="Pen"
            >
              <Icons.Pen size={20} />
            </button>
            <button
              onClick={() => update('tool', ToolType.ERASER)}
              className={`p-3 rounded-xl transition-colors ${settings.tool === ToolType.ERASER ? 'bg-blue-100 text-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
              title="Eraser"
            >
              <Icons.Eraser size={20} />
            </button>
          </div>
        </div>

        {/* Colors Section (Only active if Pen) */}
        {settings.tool === ToolType.PEN && (
          <div className="flex flex-col gap-2 border-b border-gray-100 pb-2">
             <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Color</span>
             <div className="grid grid-cols-5 gap-2">
               {COLORS.map(c => (
                 <button
                   key={c}
                   onClick={() => update('color', c)}
                   className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${settings.color === c ? 'border-gray-900 shadow-sm scale-110' : 'border-transparent'}`}
                   style={{ backgroundColor: c }}
                 />
               ))}
             </div>
          </div>
        )}

        {/* Thickness Section */}
        <div className="flex flex-col gap-2 border-b border-gray-100 pb-2">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Size</span>
          <input
            type="range"
            min="2"
            max="40"
            value={settings.width}
            onChange={(e) => update('width', parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
        </div>

         {/* Actions Section */}
         <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to clear this page?")) {
                  onClearPage();
                  setIsOpen(false);
                }
              }}
              className="flex items-center gap-2 p-2 text-red-500 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors"
            >
              <Icons.Trash size={16} />
              Clear Page
            </button>
         </div>
      </div>

      {/* Main Floating Action Button (FAB) */}
      <button
        onClick={toggleOpen}
        className={`
          w-14 h-14 rounded-full shadow-2xl flex items-center justify-center text-white transition-all duration-300 hover:scale-105 active:scale-95
          ${isOpen ? 'bg-gray-800 rotate-90' : 'bg-blue-600 rotate-0'}
        `}
        aria-label="Toggle Menu"
      >
        {isOpen ? <Icons.X size={24} /> : <Icons.Menu size={24} />}
      </button>
    </div>
  );
};

export default Controls;