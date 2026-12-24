import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import App from "./app/App";

/** Renders a route to HTML after every lazy page has loaded. */
export async function render(url: string): Promise<string> {
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
    // Keep every boundary inline so the page reads fully without JavaScript.
    { progressiveChunkSize: Number.POSITIVE_INFINITY }
  );
  return new Response(prelude).text();
}
