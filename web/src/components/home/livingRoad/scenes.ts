import { buildRoad, type Road, type RoadNode } from "./roadPath";

/**
 * Art-directed compositions. Every coordinate is in the source artwork's pixel
 * space (see docs/homepage-upgrade/runtime-assets.json for provenance), so the
 * HTML price board, pump indicator, route and car stay registered to the image
 * at every viewport size.
 */
export type Rect = { x: number; y: number; w: number; h: number };
export type Picture = { avif: string; webp: string; fallback: string };
export type SceneArt = { day: Picture; dusk: Picture; placeholder: { day: string; dusk: string } };

export type StationScene = {
  id: "wide" | "tall";
  width: number;
  height: number;
  art: SceneArt;
  road: Road;
  carBase: number;
  sign: Rect;
  strip?: Rect;
  pump: Rect;
  occluder?: string;
};

export type RoadScene = { width: number; height: number; art: SceneArt; road: Road; carBase: number; markers: number[] };

const ASSET = "/assets/home";
const V = "v1";

function picture(name: string, widths: number[]): Picture {
  return {
    avif: widths.map((w) => `${ASSET}/lr-${name}-${w}.${V}.avif ${w}w`).join(", "),
    webp: widths.map((w) => `${ASSET}/lr-${name}-${w}.${V}.webp ${w}w`).join(", "),
    fallback: `${ASSET}/lr-${name}-${widths[0]}.${V}.webp`,
  };
}

export const CAR_ART = {
  day: { avif: `${ASSET}/lr-car-day-480.${V}.avif`, webp: `${ASSET}/lr-car-day-480.${V}.webp` },
  dusk: { avif: `${ASSET}/lr-car-dusk-480.${V}.avif`, webp: `${ASSET}/lr-car-dusk-480.${V}.webp` },
  /** Ground-contact point inside the cropped cutout, as fractions of its box. */
  anchor: { x: 0.497, y: 0.905 },
  aspect: 707 / 1286,
};

const PLACEHOLDER = {
  "wide-day": "data:image/webp;base64,UklGRowAAABXRUJQVlA4IIAAAAAwBACdASoYABAAPu1kqU4ppaOiMAgBMB2JZACdMoAC8N96eVWl7TuJLYAA/usT1z5eA5o0nvp0nF2YjZRptiocgz/gPZWBRHgdDJsHZq/4i06kd8sd7/zRbzgsAngtDlgJ3OiaBXsW5OJ2XJ2XCL4oZZx47zFSEOwFCvizHZAAAA==",
  "wide-dusk": "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAACwBACdASoYABAAPu1kq04ppaQiMAgBMB2JZgCdLwGUCf/gJxnsTgYEiVEYyx8AAP6iLsAbEEAtJZfUuQF7Fti6ljJoy8vfnxNU3Be9VF/T8aNfbSxGe8JNG3FOHXD4AKMdc50egyCu/KFbAAA=",
  "tall-day": "data:image/webp;base64,UklGRrQAAABXRUJQVlA4IKgAAABwBgCdASoYACQAPuFcp02opSOiNVgMARAcCWIAp0eIe5gnX91ZV3/pkp1oWHIs4YbOcDrS/p3BSZ55oQAA/sV4fV8WQ0tbTsZ14KPtrjTeQ7N5NC3Q+VuqDImfsGHaiDQINid8Et13XzyMgiYfrgjsJUGx6GxlEPxYrQTzrRfMOXc59obEJOrn//bNpFf5C1wCa1SEcMv8iy+4rvtHRFZX7IN8UQ6AAAA=",
  "tall-dusk": "data:image/webp;base64,UklGRqQAAABXRUJQVlA4IJgAAADwBQCdASoYACQAPu1kqU6ppaOiKqwBMB2JQBahGxA/LCqqhIzaPLEcB7SOo09BJkIiaN2zo3mkAAD+zUt72gwJEyny6SECSDyOvvg9flvedBFHHb1i10hJwlQubcx8PAfghahNjIsKEhSsBe4Gg2ueA3QMhYbYqSNJNgMCpPkEm3UgXK8HK53ToO71miE1FbTjC7GT30mAAA==",
  "road-day": "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAAAQBACdASoYABAAPu1Ct1apoqakGAEwHYlqAJ0ygAL/UIf/sK4ytGKGiAD+6xMYWQCOa6/ZZFVAu8dYsepjh1A8QH5tSkFTkK/K9m6UgpLrb9KxfrLKBkzJrxdM+AgK59nldDAJAB3Y5dgAAAA=",
  "road-dusk": "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAwBACdASoYABAAPu1iqU2ppaQiMAgBMB2JagCdMoADUhwe8vWq6fNoaAAA/iabP7XMVIkB8UunRQ4iZDDg7k5hQ8LeXcUD0+RK9a5HWIKDwkFa0XhfT80xRqO9oQS1wAA=",
};

const WIDE_ROAD: RoadNode[] = [
  { x: 1127, y: 727, w: 0.124 },
  { x: 1000, y: 737, w: 0.116 },
  { x: 860, y: 733, w: 0.102 },
  { x: 745, y: 712, w: 0.086 },
  { x: 655, y: 688, w: 0.066 },
  { x: 606, y: 664, w: 0.052 },
  { x: 618, y: 646, w: 0.043 },
  { x: 642, y: 632, w: 0.036 },
  { x: 660, y: 616, w: 0.03 },
  { x: 656, y: 602, w: 0.026 },
  { x: 634, y: 593, w: 0.022 },
  { x: 604, y: 584, w: 0.019 },
  { x: 584, y: 574, w: 0.016 },
  { x: 590, y: 565, w: 0.015 },
  { x: 610, y: 557, w: 0.013 },
  { x: 628, y: 553, w: 0.012 },
];

const TALL_ROAD: RoadNode[] = [
  { x: 498, y: 1072, w: 0.2 },
  { x: 590, y: 1068, w: 0.186 },
  { x: 700, y: 1050, w: 0.16 },
  { x: 800, y: 1012, w: 0.134 },
  { x: 866, y: 960, w: 0.11 },
  { x: 868, y: 905, w: 0.092 },
  { x: 836, y: 860, w: 0.078 },
  { x: 772, y: 830, w: 0.066 },
  { x: 690, y: 806, w: 0.056 },
  { x: 600, y: 791, w: 0.048 },
  { x: 480, y: 778, w: 0.041 },
  { x: 380, y: 764, w: 0.035 },
  { x: 300, y: 747, w: 0.03 },
  { x: 240, y: 728, w: 0.025 },
  { x: 196, y: 708, w: 0.021 },
  { x: 168, y: 692, w: 0.018 },
];

const SCENIC_ROAD: RoadNode[] = [
  { x: 812, y: 985, w: 0.15 },
  { x: 796, y: 880, w: 0.117 },
  { x: 786, y: 800, w: 0.088 },
  { x: 802, y: 740, w: 0.067 },
  { x: 850, y: 702, w: 0.054 },
  { x: 882, y: 677, w: 0.044 },
  { x: 852, y: 656, w: 0.036 },
  { x: 772, y: 640, w: 0.03 },
  { x: 662, y: 626, w: 0.025 },
  { x: 562, y: 609, w: 0.021 },
  { x: 474, y: 594, w: 0.018 },
  { x: 410, y: 577, w: 0.015 },
  { x: 346, y: 561, w: 0.013 },
  { x: 290, y: 543, w: 0.011 },
  { x: 236, y: 522, w: 0.0095 },
  { x: 196, y: 503, w: 0.009 },
];

function art(name: "wide" | "tall" | "road", widths: number[]): SceneArt {
  return {
    day: picture(`${name}-day`, widths),
    dusk: picture(`${name}-dusk`, widths),
    placeholder: { day: PLACEHOLDER[`${name}-day`], dusk: PLACEHOLDER[`${name}-dusk`] },
  };
}

export const WIDE_SCENE: StationScene = {
  id: "wide",
  width: 1536,
  height: 1024,
  art: art("wide", [1536, 1024]),
  road: buildRoad(WIDE_ROAD, 1536, 1024),
  carBase: 0.124,
  sign: { x: 978, y: 107, w: 407, h: 266 },
  strip: { x: 1008, y: 386, w: 347, h: 50 },
  pump: { x: 1216, y: 598, w: 52, h: 26 },
};

export const TALL_SCENE: StationScene = {
  id: "tall",
  width: 1024,
  height: 1536,
  art: art("tall", [1024, 720]),
  road: buildRoad(TALL_ROAD, 1024, 1536),
  carBase: 0.2,
  // Includes the painted steel frame (26px each side) so the board's CSS frame continues it below the crop.
  sign: { x: 92, y: 1128, w: 840, h: 408 },
  pump: { x: 614, y: 941, w: 37, h: 22 },
  // Canopy roof, so the car passes behind it on the far side of the forecourt.
  occluder: "polygon(12.99% 52.34%, 20.9% 50.98%, 56.25% 50.85%, 69.73% 53.78%, 69.73% 55.01%, 12.99% 54.04%)",
};

export const ROAD_SCENE: RoadScene = {
  width: 1536,
  height: 1024,
  art: art("road", [1536, 1024]),
  road: buildRoad(SCENIC_ROAD, 1536, 1024),
  carBase: 0.15,
  markers: [25, 100, 300, 1000],
};

export function pct(value: number, total: number) {
  return `${((value / total) * 100).toFixed(3)}%`;
}
