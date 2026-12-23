import { SHELF_ROW_SIZE } from "../constants/shelf";

export function chunkShelves<T>(items: readonly T[]): T[][] {
  const shelves: T[][] = [];
  for (let i = 0; i < items.length; i += SHELF_ROW_SIZE) {
    shelves.push(items.slice(i, i + SHELF_ROW_SIZE));
  }
  return shelves;
}
