import type { ImageSourcePropType } from "react-native";
import { buildRoad, type Road, type RoadNode } from "../../../utils/roadPath";

/**
 * The website's Living Road artwork, shared so the app and karburantisot.com tell
 * the same story. Every coordinate is in the source image's own pixels, so the
 * native price board, pump light, route and car stay registered at any size.
 */
export type SceneTheme = "day" | "dusk";
export type Rect = { x: number; y: number; w: number; h: number };

export const CAR_ART: Record<SceneTheme, ImageSourcePropType> = {
  day: require("../../../../assets/home/lr-car-day-480.webp"),
  dusk: require("../../../../assets/home/lr-car-dusk-480.webp"),
};
/** Ground-contact point inside the car cutout, as fractions of its box. */
export const CAR_ANCHOR = { x: 0.497, y: 0.905 };
export const CAR_ASPECT = 707 / 1286;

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

export const STATION_SCENE = {
  width: 1024,
  height: 1536,
  art: {
    day: require("../../../../assets/home/lr-tall-day-1024.webp") as ImageSourcePropType,
    dusk: require("../../../../assets/home/lr-tall-dusk-1024.webp") as ImageSourcePropType,
  },
  road: buildRoad(TALL_ROAD, 1024, 1536) as Road,
  carBase: 0.2,
  /** Painted sign, steel frame included; the native board continues it below the crop. */
  sign: { x: 92, y: 1128, w: 840, h: 408 } as Rect,
  /** Width of the painted steel frame on each side of the sign face. */
  signFrame: 26,
  pump: { x: 614, y: 941, w: 37, h: 22 } as Rect,
  /** Canopy roof, so the car passes behind it on the far side of the forecourt. */
  occluder: [
    [133, 804], [214, 783], [576, 781], [714, 826], [714, 845], [133, 830],
  ] as [number, number][],
};

export const ROAD_SCENE = {
  width: 1536,
  height: 1024,
  art: {
    day: require("../../../../assets/home/lr-road-day-1024.webp") as ImageSourcePropType,
    dusk: require("../../../../assets/home/lr-road-dusk-1024.webp") as ImageSourcePropType,
  },
  road: buildRoad(SCENIC_ROAD, 1536, 1024) as Road,
  carBase: 0.15,
  markers: [25, 100, 300, 1000],
};
