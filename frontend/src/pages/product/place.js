// Where the shoe stands on a product page, for the 3D shoe and for its picture. The picture lies
// exactly on top of the 3D shoe, so one can replace the other without a jump.
import { CAMERA, view } from '../../three/canvas/stage.js';
import { STAND } from '../../three/canvas/poses.js';

export const FACING = -0.42; // how far the shoe turns to the visitor when it rests
export const PHONE = '(max-aspect-ratio: 1/1)';
export const layoutNow = () => (window.matchMedia(PHONE).matches ? 'phone' : 'wide');

// The shoe seen from the side, before scaling: its length, and its middle beside the model's centre.
const LENGTH = 1.996;
const MIDDLE = 0.011;
// Its near side is this much closer to the camera. The camera looks down on the shoe, so perspective
// moves the 3D shoe a little lower than its picture. Measured.
const NEAR = 0.3;
// Our pictures sit in a 4:3 box. The sole of the side view is this far down in it.
const SOLE_IN_BOX = 0.5 + 518 / 675 / 2;

// The 4:3 box of the picture, in pixels from the top left of the screen.
export function shoeBox() {
  const { x, ground, scale } = STAND[layoutNow()];
  const size = { width: document.documentElement.clientWidth, height: window.innerHeight };
  const unit = (size.height / view(size).height) * scale;
  const width = LENGTH * unit;
  const height = width * 0.75;
  return {
    left: (0.5 + x) * size.width + MIDDLE * unit - width / 2,
    top: (0.5 + ((ground - 0.5) * CAMERA.distance) / (CAMERA.distance - NEAR * scale)) * size.height - SOLE_IN_BOX * height,
    width,
    height,
  };
}
