import React, { useState, useEffect, useCallback, useRef } from 'react';
import DrawingCanvas from './components/DrawingCanvas';
import Controls from './components/Controls';
import Header from './components/Header';
import { 
  Stroke, 
  BoardData, 
  DrawingSettings, 
  ToolType, 
  PageData,
  Point
} from './types';
import { 
  initFirebase, 
  subscribeToBoard, 
  saveBoardData, 
  StorageStatus, 
  getCurrentUser,
  isFirebaseAvailable
} from './services/firebaseService';

// --- Geometry Helpers for Circle-to-Erase ---

const getDistance = (p1: Point, p2: Point) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
};

const getPathLength = (points: Point[]) => {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += getDistance(points[i-1], points[i]);
  }
  return len;
};

const isClosedLoop = (points: Point[]) => {
  if (points.length < 10) return false; // Need enough points to form a shape
  const len = getPathLength(points);
  // Minimum length to prevent accidental dots being interpreted as gestures
  if (len < 100) return false; 
  
  const gap = getDistance(points[0], points[points.length - 1]);
  // If start and end are close enough (relative to screen size), consider it a loop
  return gap < 60; 
};

const isPointInPolygon = (p: Point, polygon: Point[]) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    
    const intersect = ((yi > p.y) !== (yj > p.y))
        && (p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

const isStrokeInside = (stroke: Stroke, polygon: Point[]) => {
  // A stroke is considered "inside" if all its points are inside the lasso polygon.
  // For strict deletion, we require the whole stroke to be contained.
  if (stroke.points.length === 0) return false;
  
  for (const p of stroke.points) {
    if (!isPointInPolygon(p, polygon)) return false;
  }
  return true;
};

// --- Main App Component ---

// Debounce helper to prevent excessive writes
const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

const App: React.FC = () => {
  // --- State: UI Layout ---
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });

  // --- State: Board Data ---
  const [boardData, setBoardData] = useState<BoardData>({ pages: [[]] });
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  
  // --- State: Tools ---
  const [settings, setSettings] = useState<DrawingSettings>({
    color: '#000000',
    width: 5,
    tool: ToolType.PEN,
  });

  // --- State: Persistence ---
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    isConnected: false,
    userId: null,
    lastSynced: null,
    error: null
  });
  const [isSaving, setIsSaving] = useState(false);
  
  // Debounce the board data for saving
  const debouncedBoardData = useDebounce(boardData, 1000); 

  // --- Effects ---

  // 1. Handle Window Resize
  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 2. Initialize Firebase & Subscription
  useEffect(() => {
    const setupFirebase = async () => {
      const initResult = await initFirebase();
      
      if (initResult.success) {
        const user = getCurrentUser();
        // Use anonymous ID or fallback to 'demo-user' if auth fails but app exists
        const userId = user ? user.uid : (window.__initial_auth_token ? 'pending-auth' : 'demo-user');

        setStorageStatus(prev => ({
          ...prev,
          isConnected: true,
          userId: userId,
          error: null
        }));

        // Subscribe to real-time updates
        const unsubscribe = subscribeToBoard(
          userId,
          (newData) => {
            if (newData) {
               // Determine if we need to update local state to avoid clobbering active drawing
               // In a real app, strict operational transformation (OT) or CRDTs would be used.
               // For MVP, we simply update if the incoming data length is different or significantly changed.
               setBoardData(newData);
               // Ensure page index is valid
               setCurrentPageIndex(prev => Math.min(prev, newData.pages.length - 1));
            }
          },
          (error) => {
             setStorageStatus(prev => ({ ...prev, error }));
          }
        );

        return () => unsubscribe();
      } else {
        setStorageStatus(prev => ({ 
          ...prev, 
          isConnected: false, 
          error: initResult.error || "Init Failed" 
        }));
      }
    };

    setupFirebase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3. Auto-Save Effect
  useEffect(() => {
    const save = async () => {
      // Only save if we are connected and have a valid user
      if (isFirebaseAvailable() && storageStatus.userId) {
        setIsSaving(true);
        try {
          await saveBoardData(storageStatus.userId, debouncedBoardData);
          setStorageStatus(prev => ({ ...prev, lastSynced: new Date(), error: null }));
        } catch (e: any) {
          setStorageStatus(prev => ({ ...prev, error: "Save failed" }));
        } finally {
          // Keep the "Saving..." indicator visible briefly for better UX
          setTimeout(() => setIsSaving(false), 500);
        }
      }
    };

    // Only run save if data isn't empty (or is explicitly empty but initialized)
    save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedBoardData]); 


  // --- Event Handlers ---

  const handleStrokeComplete = (newStroke: Stroke) => {
    setBoardData(prev => {
      const newPages = [...prev.pages];
      let currentPageStrokes = [...newPages[currentPageIndex]];

      // Lasso/Circle Erase Logic
      if (newStroke.isEraser && isClosedLoop(newStroke.points)) {
        // Filter out existing strokes that are completely inside the eraser loop
        currentPageStrokes = currentPageStrokes.filter(
          existingStroke => !isStrokeInside(existingStroke, newStroke.points)
        );
        // We do NOT add the eraser stroke itself when it acts as a lasso gesture.
      } else {
        // Normal behavior: append stroke (ink or white eraser line)
        currentPageStrokes.push(newStroke);
      }

      newPages[currentPageIndex] = currentPageStrokes;
      return { pages: newPages };
    });
  };

  const handleUpdateSettings = (newSettings: Partial<DrawingSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const handleAddPage = () => {
    setBoardData(prev => ({
      pages: [...prev.pages, []] // Add empty page
    }));
    // Navigate to new page
    setCurrentPageIndex(boardData.pages.length);
  };

  const handleClearPage = () => {
    setBoardData(prev => {
      const newPages = [...prev.pages];
      newPages[currentPageIndex] = []; // Empty current page
      return { pages: newPages };
    });
  };

  const handlePrevPage = () => {
    if (currentPageIndex > 0) setCurrentPageIndex(currentPageIndex - 1);
  };

  const handleNextPage = () => {
    if (currentPageIndex < boardData.pages.length - 1) setCurrentPageIndex(currentPageIndex + 1);
  };

  // Safe access to current page strokes
  const currentStrokes: PageData = boardData.pages[currentPageIndex] || [];

  return (
    <div className="flex flex-col h-screen w-screen bg-white overflow-hidden">
      
      <Header 
        currentPage={currentPageIndex}
        totalPages={boardData.pages.length}
        onPrev={handlePrevPage}
        onNext={handleNextPage}
        onAddPage={handleAddPage}
        status={storageStatus}
        isSaving={isSaving}
      />

      <main className="flex-1 relative touch-none bg-white mt-16">
        <DrawingCanvas 
          width={dimensions.width}
          height={dimensions.height - 64} // Subtract header height
          strokes={currentStrokes}
          settings={settings}
          onStrokeComplete={handleStrokeComplete}
        />
      </main>

      <Controls 
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onClearPage={handleClearPage}
      />
    </div>
  );
};

export default App;