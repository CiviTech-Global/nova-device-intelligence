export type Category = 'phones' | 'tablets' | 'watches' | 'earbuds' | 'chargers' | 'cases';
export type Brand = 'Apple' | 'Samsung' | 'Google' | 'OnePlus' | 'Huawei' | 'Honor';
export type Shot = 'pair' | 'back' | 'front' | 'detail' | 'side' | 'angle' | 'open';

export interface Finish {
  id: string;
  name: string;
  /** Colour chip shown to shoppers. */
  swatch: string;
  /** Material colours for the 3D viewer. */
  back: string;
  frame: string;
  logo: string;
  band?: string;
  wall?: string;
}

export interface Option {
  id: string;
  label: string;
  note?: string;
  /** List price in US cents. The database price wins once the API is connected. */
  price: number;
}

export interface Product {
  id: string;
  brand: Brand;
  name: string;
  category: Category;
  line: string;
  description: string;
  /** Year and month of release, for "newest" sorting. */
  released: string;
  /** What the options vary: "Storage", "Size"... Undefined when there is only one. */
  optionName?: string;
  options: Option[];
  /** Pre-discount price in cents for the first option, when the store is running an offer. */
  was?: number;
  facts: { screen?: number; hz?: number; battery?: number; weight?: number; water?: string };
  specs: [group: string, rows: [label: string, value: string][]][];
  notice?: string;
  fits?: string[];
  goesWith: string[];
  sources: [label: string, url: string][];
}

export interface ProductView extends Product {
  finishes: Finish[];
  shots: Shot[];
  has3d: boolean;
}
