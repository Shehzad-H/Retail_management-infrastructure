function withinOneEdit(first, second) {
  if (Math.abs(first.length - second.length) > 1) return false;
  if (first.length > second.length) return withinOneEdit(second, first);
  let i = 0;
  while (i < first.length && first[i] === second[i]) i++;
  if (i === first.length) return true;
  if (first.length < second.length) return first.slice(i) === second.slice(i + 1);
  return first.slice(i + 1) === second.slice(i + 1)
    || (first[i] === second[i + 1] && first[i + 1] === second[i]
      && first.slice(i + 2) === second.slice(i + 2));
}

export function matchesProduct(product, query) {
  const name = product.name.toLowerCase();
  const words = name.split(/[^\p{L}\p{N}]+/u);
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean).every(token =>
    name.includes(token) || String(product.sku).includes(token)
    || (token.length >= 3 && !/^\d+$/.test(token) && words.some(word => withinOneEdit(token, word)))
  );
}

export const productCategories = [
  { id: 'webcam', label: 'Webcams', match: /webcam/i },
  { id: 'laptop', label: 'Laptops', match: /laptop/i },
  { id: 'tablet', label: 'Tablets', match: /tablet(?! keyboard)/i },
  { id: 'phone', label: 'Phones', match: /smartphone/i },
  { id: 'monitor', label: 'Monitors and displays', match: /monitor|smart tv|projector/i },
  { id: 'headphones', label: 'Headphones and earbuds', match: /headphones?|earbuds?|earphones?/i },
  { id: 'speaker', label: 'Speakers', match: /speaker/i },
  { id: 'keyboard', label: 'Keyboards and mice', match: /keyboard|mouse/i },
  { id: 'controller', label: 'Gaming gear', match: /game controller|graphics card/i },
  { id: 'router', label: 'Networking', match: /router|modem/i },
  { id: 'storage', label: 'Storage', match: /drive|memory card|microsd|\bssd\b/i },
  { id: 'camera', label: 'Cameras and accessories', match: /camera|dslr|selfie|monopod/i },
  { id: 'accessory', label: 'Other electronics', match: /charger|charging mat|battery pack|phone case|smartwatch|streamer|blu-ray|printer/i },
];

export function productCategory(product) {
  return productCategories.find(category => category.match.test(product.name));
}
