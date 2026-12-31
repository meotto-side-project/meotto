import { BOARD_PAGE_SIZE } from "../constants/board";

export const getBoardPageCount = (totalCount: number) =>
  Math.max(1, Math.ceil(totalCount / BOARD_PAGE_SIZE));
