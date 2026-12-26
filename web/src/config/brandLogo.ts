import x1 from "../assets/logo/logo-44.webp?no-inline";
import x125 from "../assets/logo/logo-55.webp";
import x15 from "../assets/logo/logo-66.webp";
import x2 from "../assets/logo/logo-88.webp";
import x3 from "../assets/logo/logo-132.webp";

/** One file per pixel density at 44 CSS px: browsers blur this artwork when they downscale it. */
export const BRAND_LOGO = {
  src: x1,
  srcSet: `${x1} 1x, ${x125} 1.25x, ${x15} 1.5x, ${x2} 2x, ${x3} 3x`,
  width: 44,
  height: 44,
};
