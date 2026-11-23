import React, { useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

interface DrawingCanvasProps {
  promptText?: string;
  allowMouse?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}

export const DrawingCanvas = ({ promptText = "Draw Here", allowMouse = false, disabled = false, children }: DrawingCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The active stroke lives in a ref, not state: a light/quick Pencil contact can
  // deliver pointerdown → moves → pointerup before React re-renders, and a
  // state-based flag would drop every one of those events (the whole stroke).
  const strokeRef = useRef<{ id: number; x: number; y: number } | null>(null);
  // We use this ref to track if we've calibrated the canvas dimensions yet
  const hasSized = useRef(false);

  const calibrateCanvasSize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // By calculating this right when the user touches the screen, 
    // we bypass any layout shifts that happened during the initial mount.
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    
    hasSized.current = true;
  };

  // Light touches report pressure near 0; floor it so soft writing stays visible.
  const widthFor = (e: PointerEvent) =>
    e.pointerType === 'pen' ? Math.max(e.pressure, 0.25) * 6 + 1 : 3;

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'pen' && (!allowMouse || e.pointerType !== 'mouse')) return;

    if (!hasSized.current) {
      calibrateCanvasSize();
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    // Keep receiving this pointer's events even if it grazes the canvas edge or
    // passes over the clear button, instead of ending the stroke there.
    canvas.setPointerCapture(e.pointerId);

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    strokeRef.current = { id: e.pointerId, x, y };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e293b';
    ctx.fillStyle = '#1e293b';
    // Draw a dot immediately so a contact with no movement (a tap, a dakuten
    // dot, a skimming touch) still leaves a mark.
    ctx.beginPath();
    ctx.arc(x, y, widthFor(e.nativeEvent) / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.id !== e.pointerId) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    // Safari batches Pencil samples between frames; use all of them so fast
    // strokes aren't flattened into a few straight segments.
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const s of samples.length ? samples : [e.nativeEvent]) {
      const x = s.clientX - rect.left;
      const y = s.clientY - rect.top;
      ctx.beginPath();
      ctx.moveTo(stroke.x, stroke.y);
      ctx.lineTo(x, y);
      ctx.lineWidth = widthFor(s);
      ctx.stroke();
      stroke.x = x;
      stroke.y = y;
    }
  };

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (strokeRef.current?.id !== e.pointerId) return;
    strokeRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Expose clear to parent (a standard React forwardRef is better here for real apps)
  useEffect(() => {
    (window as any).__clearCanvas = clearCanvas;
    return () => { delete (window as any).__clearCanvas; };
  }, []);

  return (
    <div className={`relative w-[80%] mx-auto aspect-[4/3.75] max-h-[41vh] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm select-none ${disabled ? 'pointer-events-none' : ''}`}>
      <div className="absolute top-4 left-4 text-xs font-medium text-slate-300 uppercase tracking-widest pointer-events-none">
        {promptText}
      </div>
      {children}
      <canvas
        ref={canvasRef}
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
        className="w-full h-full cursor-crosshair touch-none"
        style={{ touchAction: 'none' }} 
      />
      <button 
        onPointerDown={(e) => {
          if (e.pointerType === 'pen' || allowMouse) clearCanvas();
        }}
        className="absolute bottom-4 right-4 p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors select-none touch-none cursor-pointer"
      >
        <RefreshCw size={18} />
      </button>
    </div>
  );
};
