import React from 'react';
import { Icons } from './Icon.tsx';
import { StorageStatus } from '../services/firebaseService';

interface HeaderProps {
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
  onAddPage: () => void;
  status: StorageStatus;
  isSaving: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  currentPage, 
  totalPages, 
  onPrev, 
  onNext, 
  onAddPage,
  status,
  isSaving
}) => {
  return (
    <div className="fixed top-0 left-0 right-0 h-16 bg-white/90 backdrop-blur-sm border-b border-gray-200 flex items-center justify-between px-4 z-40 shadow-sm">
      
      {/* Left: Branding & Status */}
      <div className="flex items-center gap-4">
        <div className="hidden md:block">
           <h1 className="font-bold text-lg text-gray-800">SmartBoard<span className="text-blue-600">Pro</span></h1>
        </div>
        
        {/* Status Indicator */}
        <div className="flex items-center gap-2 text-xs font-medium bg-gray-100 px-3 py-1.5 rounded-full">
          {status.isConnected ? (
             <span className="text-green-600 flex items-center gap-1"><Icons.Connected size={12}/> Online</span>
          ) : (
             <span className="text-gray-500 flex items-center gap-1"><Icons.Disconnected size={12}/> Offline</span>
          )}
          {status.userId && <span className="text-gray-400 border-l border-gray-300 pl-2 max-w-[80px] truncate">{status.userId}</span>}
          {status.error && <Icons.Error size={14} className="text-red-500" title={status.error}/>}
        </div>
      </div>

      {/* Center: Page Navigation */}
      <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-gray-50 p-1 rounded-xl border border-gray-200">
        <button 
          onClick={onPrev} 
          disabled={currentPage === 0}
          className="p-2 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all text-gray-700"
        >
          <Icons.Prev size={18} />
        </button>
        
        <span className="text-sm font-semibold text-gray-700 min-w-[80px] text-center select-none">
          Page {currentPage + 1} of {totalPages}
        </span>
        
        <button 
          onClick={onNext} 
          disabled={currentPage === totalPages - 1}
          className="p-2 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all text-gray-700"
        >
          <Icons.Next size={18} />
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Save Status - Auto-save feedback */}
        <div className={`transition-all duration-500 flex items-center gap-1 text-xs font-bold ${isSaving ? 'opacity-100 text-blue-600' : 'opacity-0 text-gray-400'}`}>
            <Icons.Save size={14} className="animate-pulse" />
            <span className="hidden sm:inline">SAVING...</span>
        </div>

        <button 
          onClick={onAddPage}
          className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium shadow-sm transition-colors"
        >
          <Icons.Plus size={16} />
          <span className="hidden sm:inline">New Page</span>
        </button>
      </div>
    </div>
  );
};

export default Header;