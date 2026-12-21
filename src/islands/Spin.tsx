import type { ProductSpin } from "@commercus/storefront";
import { useEffect, useRef, useState } from "preact/hooks";

interface Props {
  spin: ProductSpin;
  /** What it shows, for a screen reader: the product's title. */
  title: string;
}

/** How far a drag goes for one frame, in pixels. */
const STEP = 8;

/**
 * A 360° view: the frames Commercus keeps for a product (rendered around it, per colour), turned
 * through by dragging, swiping or the arrow keys. The first frame loads with the page; the others once
 * the view is on screen, so a visitor who never scrolls to it downloads one image.
 */
export default function Spin({ spin, title }: Props) {
  const frames = spin.frames;
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number } | null>(null);

  // Another spin (another colour chosen) starts at its first frame.
  useEffect(() => setIndex(0), [spin]);

  useEffect(() => {
    const element = root.current;
    if (!element || loaded) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setLoaded(true);
        observer.disconnect();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [loaded]);

  const turn = (to: number) => setIndex(((to % frames.length) + frames.length) % frames.length);
  const first = frames[0];
  if (!first) return null;

  return (
    <div
      ref={root}
      class="spin"
      role="slider"
      tabIndex={0}
      aria-label={`${title}, 360°: sleep of gebruik de pijltjestoetsen om te draaien`}
      aria-valuemin={1}
      aria-valuemax={frames.length}
      aria-valuenow={index + 1}
      onPointerDown={(event) => {
        drag.current = { x: event.clientX, from: index };
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (drag.current) turn(drag.current.from - Math.round((event.clientX - drag.current.x) / STEP));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") turn(index + 1);
        else if (event.key === "ArrowRight") turn(index - 1);
        else return;
        event.preventDefault();
      }}
    >
      {frames.map((frame, i) =>
        i === 0 || loaded ? (
          <img
            key={frame.url}
            src={frame.url}
            alt=""
            width={frame.width}
            height={frame.height}
            draggable={false}
            hidden={i !== index}
          />
        ) : null,
      )}
      <span class="spin-badge" aria-hidden="true">360°</span>
    </div>
  );
}
