// Where the shoe stands on a product page, for the 3D shoe and for its picture. The picture lies
// exactly on top of the 3D shoe, so one can replace the other without a jump.
import { CAMERA, view } from '../../three/canvas/stage.js';
import { STAND } from '../../three/canvas/poses.js';
import { sideHeight } from '../../data/catalogue.js';

export const FACING = -0.42; // how far the shoe turns to the visitor when it rests
export const PHONE = '(max-aspect-ratio: 1/1)';
export const layoutNow = () => (window.matchMedia(PHONE).matches ? 'phone' : 'wide');

// The shoe seen from the side, before scaling: its length (the same for every type), and its middle
// beside the model's centre (the boot and the loafer are centred by their build script).
const LENGTH = 1.996;
const MIDDLE = { sneaker: 0.011, chelsea: 0, loafer: 0 };
// Its near side is this much closer to the camera. The camera looks down on the shoe, so perspective
// moves the 3D shoe a little lower than its picture. Measured.
const NEAR = 0.3;
// The box of the picture, 4:3 or taller for a tall shoe, so the side picture always fills its width.
// `ratio` is height / width; the sole of the side view is `sole` down from its top.
export const boxShape = (type) => {
  const picture = sideHeight(type) / 900;
  const ratio = Math.max(0.75, picture);
  return { ratio, sole: 0.5 + picture / ratio / 2 };
};

// The opposite of shoeBox: the pose that fits the side view of a shoe into an area of the screen
// (pixels: top, bottom, width), as large as it fits and centred in it.
export function fitPose(type, { top, bottom, width }) {
  const size = { width: document.documentElement.clientWidth, height: window.innerHeight };
  const tall = sideHeight(type) / 900;
  const across = Math.max(40, Math.min(width, (bottom - top) / tall));
  const scale = across / ((LENGTH * size.height) / view(size).height);
  const sole = (top + bottom) / 2 + (across * tall) / 2;
  const depth = CAMERA.distance / (CAMERA.distance - NEAR * scale);
  return { x: 0, ground: 0.5 + (sole / size.height - 0.5) / depth, scale };
}

// The box of the picture, in pixels from the top left of the screen. `pose` is where the 3D shoe
// stands (x, ground, scale in stage.shoe): a product page's stand unless another page says.
export function shoeBox(type = 'sneaker', pose = STAND[layoutNow()]) {
  const { ratio, sole } = boxShape(type);
  const { x, ground, scale } = pose;
  const size = { width: document.documentElement.clientWidth, height: window.innerHeight };
  const unit = (size.height / view(size).height) * scale;
  const width = LENGTH * unit;
  const height = width * ratio;
  return {
    left: (0.5 + x) * size.width + MIDDLE[type] * unit - width / 2,
    top: (0.5 + ((ground - 0.5) * CAMERA.distance) / (CAMERA.distance - NEAR * scale)) * size.height - sole * height,
    width,
    height,
  };
}
