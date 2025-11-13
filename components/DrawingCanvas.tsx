import React, { useRef, useState, useEffect } from 'react';
import { Eraser, Pen, RotateCcw, Download, Check } from 'lucide-react';

interface DrawingCanvasProps {
  onSave: (imageData: string) => void;
  onCancel: () => void;
}

const COLORS = ['#000000', '#2563eb', '#dc2626', '#16a34a', '#d97706', '#9333ea'];
const BRUSH_SIZES = [2, 4, 8, 12];

const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ onSave, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(2);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Set canvas resolution based on display size
    const rect = canvas.parentElement?.getBoundingClientRect();
    if (rect) {
        canvas.width = rect.width;
        canvas.height = 400; // Fixed height
        
        // Initialize white background (transparent backgrounds handle poorly in some viewers)
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pos = getPos(e);
    
    ctx.lineWidth = tool === 'eraser' ? 20 : lineWidth;
    ctx.lineCap = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;

    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.closePath();
    }
  };

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-100 p-3 rounded-lg border border-slate-200">
        <div className="flex items-center gap-3">
            {/* Tools */}
            <div className="flex bg-white rounded-md p-1 border border-slate-200 shadow-sm">
                <button 
                    type="button"
                    onClick={() => setTool('pen')}
                    className={`p-2 rounded transition-colors ${tool === 'pen' ? 'bg-blue-100 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
                    title="Pen"
                >
                    <Pen size={18} />
                </button>
                <button 
                    type="button"
                    onClick={() => setTool('eraser')}
                    className={`p-2 rounded transition-colors ${tool === 'eraser' ? 'bg-blue-100 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
                    title="Eraser"
                >
                    <Eraser size={18} />
                </button>
            </div>

            {/* Colors */}
            <div className="flex items-center gap-1 pl-2 border-l border-slate-300">
                {COLORS.map(c => (
                    <button
                        key={c}
                        type="button"
                        onClick={() => { setColor(c); setTool('pen'); }}
                        className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${color === c && tool === 'pen' ? 'border-slate-900 scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: c }}
                    />
                ))}
            </div>

            {/* Size */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-300">
                {BRUSH_SIZES.map(s => (
                    <button
                        key={s}
                        type="button"
                        onClick={() => setLineWidth(s)}
                        className={`rounded-full bg-slate-800 transition-opacity ${lineWidth === s ? 'opacity-100' : 'opacity-30 hover:opacity-60'}`}
                        style={{ width: s + 4, height: s + 4 }}
                    />
                ))}
            </div>
        </div>

        <div className="flex items-center gap-2">
             <button 
                type="button"
                onClick={clearCanvas}
                className="p-2 text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="Clear Canvas"
            >
                <RotateCcw size={18} />
            </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="border border-slate-200 rounded-lg overflow-hidden shadow-inner bg-white canvas-pattern touch-none">
        <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="w-full block cursor-crosshair"
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <button 
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
        >
            Cancel
        </button>
        <button 
            type="button"
            onClick={handleSave}
            className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-md transition-colors flex items-center gap-2"
        >
            <Check size={16} /> Save Drawing
        </button>
      </div>
    </div>
  );
};

export default DrawingCanvas;