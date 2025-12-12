import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Stroke, Point, DrawingSettings, ToolType, PageData } from '../types';

interface DrawingCanvasProps {
  strokes: PageData;
  settings: DrawingSettings;
  onStrokeComplete: (stroke: Stroke) => void;
  width: number;
  height: number;
}

const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ 
  strokes, 
  settings, 
  onStrokeComplete,
  width,
  height 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const currentStrokeRef = useRef<Point[]>([]);
  
  // High DPI Canvas Setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Scale for high DPI devices (Retina)
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    redraw(ctx);
  }, [width, height, strokes]); // Re-run when size or strokes change

  // Helper to draw a single stroke
  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length < 1) return;

    ctx.beginPath();
    ctx.lineWidth = stroke.width;
    // Eraser acts as white pen
    ctx.strokeStyle = stroke.isEraser ? '#FFFFFF' : stroke.color;

    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    
    ctx.stroke();
  };

  // Redraw entire canvas
  const redraw = (ctx: CanvasRenderingContext2D) => {
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw background (white)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Draw saved strokes
    strokes.forEach(stroke => drawStroke(ctx, stroke));

    // Draw current stroke being drawn
    if (currentStrokeRef.current.length > 0) {
      const activeStroke: Stroke = {
        points: currentStrokeRef.current,
        color: settings.color,
        width: settings.width,
        isEraser: settings.tool === ToolType.ERASER
      };
      drawStroke(ctx, activeStroke);
    }
  };

  const getCoordinates = (event: React.MouseEvent | React.TouchEvent): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in event) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
    } else {
      clientX = (event as React.MouseEvent).clientX;
      clientY = (event as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    event.preventDefault(); // Prevent scrolling on touch
    const point = getCoordinates(event);
    if (!point) return;

    setIsDrawing(true);
    currentStrokeRef.current = [point];
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) redraw(ctx);

  }, [settings]);

  const draw = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    event.preventDefault();

    const point = getCoordinates(event);
    if (!point) return;

    currentStrokeRef.current.push(point);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) redraw(ctx);

  }, [isDrawing, settings, strokes, width, height]);

  const stopDrawing = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (currentStrokeRef.current.length > 0) {
      const newStroke: Stroke = {
        points: [...currentStrokeRef.current],
        color: settings.color,
        width: settings.width,
        isEraser: settings.tool === ToolType.ERASER
      };
      onStrokeComplete(newStroke);
    }
    currentStrokeRef.current = [];
  }, [isDrawing, settings, onStrokeComplete]);

  return (
    <canvas
      ref={canvasRef}
      className="touch-none cursor-crosshair block"
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={stopDrawing}
    />
  );
};

export default DrawingCanvas;