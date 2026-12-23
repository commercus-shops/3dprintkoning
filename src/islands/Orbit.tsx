import type { ProductView } from "@commercus/storefront";
import { useEffect, useRef, useState } from "preact/hooks";

interface Props {
  /** An `ORBIT` view: a WebP per row, from low to high, each `columns` square pictures side by side. */
  view: ProductView;
  /** What it shows, for a screen reader: the product's title. */
  title: string;
}

/** How far a drag goes for one picture sideways, and for one row up or down, in pixels. */
const STEP = 8;
const ROW_STEP = 40;
const ZOOM = { min: 1, max: 2.5, step: 0.25 };

const wrap = (value: number, length: number) => ((value % length) + length) % length;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Loads [url] once; the promise settles when the browser has it. */
const loaded = new Map<string, Promise<void>>();
function load(url: string): Promise<void> {
  let promise = loaded.get(url);
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(url));
      image.src = url;
    });
    loaded.set(url, promise);
  }
  return promise;
}

/**
 * A 3D view from pictures: rendered around the product in rows from low to high, turned through by
 * dragging (sideways around it, up and down over it), the arrow keys, and zoomed with the buttons, a
 * pinch or ctrl and the wheel. No model leaves the shop: only pictures. The row it starts on loads
 * first, the others once the visitor moves; until then the view's still shows.
 */
export default function Orbit({ view, title }: Props) {
  const rows = view.files;
  const columns = view.columns ?? 1;
  const [column, setColumn] = useState(0);
  const [row, setRow] = useState(Math.min(1, rows.length - 1));
  const [zoom, setZoom] = useState(1);
  const [ready, setReady] = useState<Set<number>>(new Set());
  const drag = useRef<{ x: number; y: number; column: number; row: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);

  // Another view (another colour chosen) starts from the front again.
  useEffect(() => {
    setColumn(0);
    setRow(Math.min(1, rows.length - 1));
    setReady(new Set());
  }, [view]);

  const want = (index: number) => {
    const file = rows[index];
    if (!file) return;
    load(file.url).then(
      () => setReady((now) => (now.has(index) ? now : new Set(now).add(index))),
      () => {},
    );
  };
  useEffect(() => want(row), [view, row]);
  const everything = () => rows.forEach((_, index) => want(index));

  const turn = (to: number) => setColumn(wrap(to, columns));
  const tilt = (to: number) => setRow(clamp(to, 0, rows.length - 1));
  const zoomTo = (to: number) => setZoom(clamp(to, ZOOM.min, ZOOM.max));

  const shown = ready.has(row) ? row : [...ready].sort((a, b) => Math.abs(a - row) - Math.abs(b - row))[0];
  const file = shown === undefined ? undefined : rows[shown];
  const at = columns > 1 ? (column / (columns - 1)) * 100 : 0;

  return (
    <div
      class="orbit"
      role="application"
      aria-roledescription="3D-weergave"
      aria-label={`${title} in 3D: sleep om te draaien, of gebruik de pijltjestoetsen; plus en min zoomen`}
      tabIndex={0}
      onPointerDown={(event) => {
        // A zoom button is pressed, not dragged: capturing its pointer would take its click.
        if ((event.target as HTMLElement).closest("button")) return;
        everything();
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        if (pointers.current.size === 2) {
          const [a, b] = [...pointers.current.values()];
          pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom };
          drag.current = null;
        } else {
          drag.current = { x: event.clientX, y: event.clientY, column, row };
        }
      }}
      onPointerMove={(event) => {
        if (!pointers.current.has(event.pointerId)) return;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pinch.current && pointers.current.size === 2) {
          const [a, b] = [...pointers.current.values()];
          zoomTo((pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.distance);
        } else if (drag.current) {
          turn(drag.current.column - Math.round((event.clientX - drag.current.x) / STEP));
          tilt(drag.current.row + Math.round((event.clientY - drag.current.y) / ROW_STEP));
        }
      }}
      onPointerUp={(event) => {
        pointers.current.delete(event.pointerId);
        pinch.current = null;
        drag.current = null;
      }}
      onPointerCancel={(event) => {
        pointers.current.delete(event.pointerId);
        pinch.current = null;
        drag.current = null;
      }}
      onWheel={(event) => {
        // A pinch on a touchpad is a wheel with ctrl; a plain wheel scrolls the page.
        if (!event.ctrlKey) return;
        event.preventDefault();
        zoomTo(zoom - event.deltaY / 200);
      }}
      onKeyDown={(event) => {
        everything();
        if (event.key === "ArrowLeft") turn(column + 1);
        else if (event.key === "ArrowRight") turn(column - 1);
        else if (event.key === "ArrowUp") tilt(row + 1);
        else if (event.key === "ArrowDown") tilt(row - 1);
        else if (event.key === "+" || event.key === "=") zoomTo(zoom + ZOOM.step);
        else if (event.key === "-") zoomTo(zoom - ZOOM.step);
        else return;
        event.preventDefault();
      }}
    >
      <div
        class="orbit-frame"
        style={{
          backgroundImage: file ? `url("${file.url}")` : undefined,
          backgroundSize: `${columns * 100}% 100%`,
          backgroundPosition: `${at}% 0`,
          transform: `scale(${zoom})`,
        }}
      />
      {!file && view.still && <img class="view-still" src={view.still.url} alt="" draggable={false} />}
      {!file && <p class="view-note">Laden…</p>}
      <div class="orbit-zoom">
        <button type="button" aria-label="Inzoomen" disabled={zoom >= ZOOM.max} onClick={() => zoomTo(zoom + ZOOM.step)}>
          +
        </button>
        <button type="button" aria-label="Uitzoomen" disabled={zoom <= ZOOM.min} onClick={() => zoomTo(zoom - ZOOM.step)}>
          −
        </button>
      </div>
    </div>
  );
}
