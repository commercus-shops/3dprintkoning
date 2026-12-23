import type { ProductView } from "@commercus/storefront";
import { useEffect, useRef, useState } from "preact/hooks";

interface Props {
  /** A `MODEL` view: one GLB, shown in its colour or, without one, its own. */
  view: ProductView;
  /** What it shows, for a screen reader: the product's title. */
  title: string;
}

/** The part of `<model-viewer>` this island uses. */
interface ModelViewer extends HTMLElement {
  src: string;
  model?: { materials: { pbrMetallicRoughness: { setBaseColorFactor(colour: string): void } }[] };
}

/** Gives every material of the model [colour]: a print is one colour. Without one, the model's own. */
function paint(viewer: ModelViewer | null, colour: string | null | undefined) {
  if (!viewer?.model || !colour) return;
  for (const material of viewer.model.materials) material.pbrMetallicRoughness.setBaseColorFactor(colour);
}

/**
 * A 3D model the visitor turns and zooms: Google's `<model-viewer>`, loaded only once the visitor asks
 * for the 3D view, as it is the largest script on the page. The view's still shows until the model does.
 */
export default function Model3D({ view, title }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ModelViewer | null>(null);
  const colour = useRef(view.colour);
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  const url = view.files[0]?.url;
  colour.current = view.colour;

  useEffect(() => {
    let gone = false;
    import("@google/model-viewer").then(
      () => {
        if (gone || !host.current) return;
        const element = document.createElement("model-viewer") as ModelViewer;
        element.setAttribute("camera-controls", "");
        element.setAttribute("touch-action", "pan-y");
        element.setAttribute("shadow-intensity", "1");
        element.setAttribute("interaction-prompt", "none");
        element.setAttribute("alt", `${title} in 3D`);
        element.addEventListener("load", () => {
          paint(element, colour.current);
          setState("shown");
        });
        element.addEventListener("error", () => setState("failed"));
        host.current.append(element);
        viewer.current = element;
        if (url) element.src = url;
      },
      () => setState("failed"),
    );
    return () => {
      gone = true;
      viewer.current?.remove();
      viewer.current = null;
    };
  }, []);

  useEffect(() => {
    if (viewer.current && url && viewer.current.src !== url) viewer.current.src = url;
  }, [url]);

  useEffect(() => paint(viewer.current, view.colour), [view.colour]);

  return (
    <div class="model3d" ref={host}>
      {state !== "shown" && view.still && <img class="view-still" src={view.still.url} alt="" />}
      {state === "loading" && <p class="view-note">3D-model laden…</p>}
      {state === "failed" && <p class="view-note">Het 3D-model kan hier niet worden getoond.</p>}
    </div>
  );
}
