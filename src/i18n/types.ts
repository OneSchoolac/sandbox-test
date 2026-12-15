/** Same keys as the English catalog, any string values: the Bangla catalog
 * must cover every English key, so a missing key fails `yarn build`. */
export type Catalog<T> = {
  [K in keyof T]: T[K] extends string ? string : Catalog<T[K]>;
};
