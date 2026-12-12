import React, { useState, useEffect, useRef } from 'react';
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
    // Ink = the theme's main text color (slate-800), so strokes stay visible in
    // dark mode, where that variable flips to a light value.
    const ink = getComputedStyle(canvas).getPropertyValue('--color-slate-800').trim() || '#1e293b';
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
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

  // iPadOS Safari runs its own gesture recognizers (double-tap, text selection,
  // magnifier) on raw touches, and `touch-action: none` doesn't stop all of them
  // for the Pencil. A light contact right after a previous stroke can be claimed
  // as e.g. the second tap of a double-tap, and then no pointerdown ever reaches
  // the canvas — the whole stroke vanishes. Cancelling the native touch events
  // (non-passive, so preventDefault is honored) keeps them out of Safari's hands;
  // pointer events are still delivered.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const block = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    const opts = { passive: false } as const;
    for (const t of ['touchstart', 'touchmove', 'touchend'] as const) canvas.addEventListener(t, block, opts);
    return () => {
      for (const t of ['touchstart', 'touchmove', 'touchend'] as const) canvas.removeEventListener(t, block);
    };
  }, []);

  // Diagnostics: open the app with ?penlog to overlay the raw event stream on
  // the canvas, to see what (if anything) arrives for a stroke that vanishes.
  const [log, setLog] = useState<string[]>([]);
  const [penlog] = useState(() => new URLSearchParams(window.location.search).has('penlog'));
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!penlog || !canvas) return;
    const t0 = performance.now();
    // Repeated moves of the same pointer collapse into one line with a count, so
    // a whole stroke (and what led up to it) fits on screen.
    const add = (key: string, s: string) => setLog(l => {
      const last = l[l.length - 1];
      if (last?.startsWith(key + '|')) {
        const n = Number(last.match(/ x(\d+)$/)?.[1] ?? 1) + 1;
        return [...l.slice(0, -1), `${key}|${s} x${n}`];
      }
      return [...l.slice(-39), `${key}|${Math.round(performance.now() - t0)} ${s}`];
    });
    const onPointer = (e: PointerEvent) => {
      const kind = e.type === 'pointermove' ? (e.buttons ? 'move' : 'hover') : e.type.replace('pointer', '');
      const line = `p:${kind} ${e.pointerType} #${e.pointerId % 1000} b${e.buttons} ${e.pressure.toFixed(2)}`;
      add(e.type === 'pointermove' ? `${kind}${e.pointerId}` : `${Math.random()}`, line);
    };
    const onTouch = (e: TouchEvent) => {
      if (e.type === 'touchmove') return;
      for (const t of Array.from(e.changedTouches) as (Touch & { touchType?: string })[]) {
        add(`${Math.random()}`, `${e.type.replace('touch', 't:')} ${t.touchType ?? '?'} #${t.identifier % 1000} ${t.force.toFixed(2)} (${e.touches.length} down)`);
      }
    };
    const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const;
    for (const t of types) canvas.addEventListener(t, onPointer);
    for (const t of ['touchstart', 'touchend', 'touchcancel'] as const) canvas.addEventListener(t, onTouch);
    return () => {
      for (const t of types) canvas.removeEventListener(t, onPointer);
      for (const t of ['touchstart', 'touchend', 'touchcancel'] as const) canvas.removeEventListener(t, onTouch);
    };
  }, [penlog]);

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
        style={{ touchAction: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      />
      {penlog && (
        <pre className="absolute bottom-2 left-2 text-[10px] leading-tight text-slate-400 pointer-events-none">
          {log.map(l => l.slice(l.indexOf('|') + 1)).join('\n')}
        </pre>
      )}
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
