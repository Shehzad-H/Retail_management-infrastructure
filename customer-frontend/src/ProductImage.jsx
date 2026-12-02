import { useState } from 'react';
import { productCategory } from './catalog';

const illustrations = {
  webcam: 'webcam',
  laptop: 'laptop',
  phone: 'phone',
  monitor: 'monitor',
  headphones: 'headphones',
  keyboard: 'keyboard',
  router: 'router',
  speaker: 'speaker',
  tablet: 'tablet',
};

function illustrationFor(product) {
  const name = product.name;
  if (/\bdslr\b/i.test(name)) return 'camera';
  if (/dash camera(?! memory card)/i.test(name)) return 'dash-camera';
  if (/camera shoulder bag/i.test(name)) return 'camera-bag';
  if (/game controller/i.test(name)) return 'controller';
  if (/graphics card/i.test(name)) return 'graphics-card';
  if (/flash drive/i.test(name)) return 'flash-drive';
  if (/microsd|dash camera memory card/i.test(name)) return 'memory-card';
  if (/hard drive/i.test(name)) return 'storage';
  if (/wall charger/i.test(name)) return 'accessory';
  if (/projector/i.test(name)) return 'projector';
  if (/smart tv/i.test(name)) return 'television';
  if (/printer/i.test(name)) return 'printer';
  if (/mouse/i.test(name) && !/keyboard/i.test(name)) return 'mouse';
  if (/earbuds?|earphones?|tablet keyboard/i.test(name)) return undefined;
  return illustrations[productCategory(product)?.id];
}

export default function ProductImage({ product, className }) {
  const [failedImage, setFailedImage] = useState(null);
  const artwork = illustrationFor(product);
  const source = artwork && `/product-art/${artwork}.webp`;

  return (
    <div className={className}>
      {source && source !== failedImage
        ? <img src={source} alt="" loading="lazy" onError={() => setFailedImage(source)} />
        : <span aria-hidden="true">{product.name[0]?.toUpperCase()}</span>}
    </div>
  );
}
