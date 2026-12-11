import accepted from "../../../data/latest.json";

/** The provider of the currently accepted Europe table; it changes when ingest switches provider. */
export const EUROPE_SOURCE = {
  name: typeof accepted.source === "string" && accepted.source ? accepted.source : "the named source",
  url: typeof accepted.source_url === "string" && accepted.source_url.startsWith("https://") ? accepted.source_url : null,
};
