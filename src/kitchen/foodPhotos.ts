import type { ImageSourcePropType } from 'react-native';
import { PhotoKey, photoKeyFor } from './foodPhotoKey';

// CC0 / public-domain stock photos; see assets/food/CREDITS.md.
const PHOTOS: Record<PhotoKey, ImageSourcePropType> = {
  apples: require('../../assets/food/apples.jpg'),
  bananas: require('../../assets/food/bananas.jpg'),
  berries: require('../../assets/food/berries.jpg'),
  bread: require('../../assets/food/bread.jpg'),
  broccoli: require('../../assets/food/broccoli.jpg'),
  canned: require('../../assets/food/canned.jpg'),
  carrots: require('../../assets/food/carrots.jpg'),
  cheese: require('../../assets/food/cheese.jpg'),
  eggs: require('../../assets/food/eggs.jpg'),
  flour: require('../../assets/food/flour.jpg'),
  frozen: require('../../assets/food/frozen.jpg'),
  'ground-meat': require('../../assets/food/ground-meat.jpg'),
  lettuce: require('../../assets/food/lettuce.jpg'),
  milk: require('../../assets/food/milk.jpg'),
  onions: require('../../assets/food/onions.jpg'),
  pasta: require('../../assets/food/pasta.jpg'),
  produce: require('../../assets/food/produce.jpg'),
  'raw-meat': require('../../assets/food/raw-meat.jpg'),
  rice: require('../../assets/food/rice.jpg'),
  soup: require('../../assets/food/soup.jpg'),
  spinach: require('../../assets/food/spinach.jpg'),
  stew: require('../../assets/food/stew.jpg'),
  tomatoes: require('../../assets/food/tomatoes.jpg'),
  yogurt: require('../../assets/food/yogurt.jpg'),
};

/** A real photo for a food, or null when neither its name nor its type matches one. */
export function foodPhoto(name: string, foodType?: string): ImageSourcePropType | null {
  const key = photoKeyFor(name, foodType);
  return key ? PHOTOS[key] : null;
}
