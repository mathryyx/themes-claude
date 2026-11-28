// Un pavage inventé de 8 sur 12, en pièces de 3 et 5 carrés, dans un ordre où chacune peut tomber.
export type Cell = readonly [x: number, y: number]
export const SHAPES: readonly { readonly family: number; readonly cells: readonly Cell[] }[] = [
  { family: 1, cells: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 0]] },
  { family: 3, cells: [[5, 0], [6, 0], [7, 0], [7, 1], [7, 2]] },
  { family: 4, cells: [[2, 1], [2, 2], [3, 0], [3, 1], [3, 2]] },
  { family: 2, cells: [[5, 1], [6, 1], [6, 2], [6, 3], [6, 4]] },
  { family: 0, cells: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3]] },
  { family: 1, cells: [[4, 0], [4, 1], [4, 2], [5, 2], [5, 3]] },
  { family: 2, cells: [[1, 4], [1, 5], [2, 3], [2, 4], [3, 3]] },
  { family: 0, cells: [[3, 4], [4, 3], [4, 4], [4, 5], [5, 4]] },
  { family: 4, cells: [[5, 5], [6, 5], [7, 3], [7, 4], [7, 5]] },
  { family: 3, cells: [[0, 5], [0, 6], [1, 6], [2, 5], [2, 6]] },
  { family: 2, cells: [[4, 6], [5, 6], [5, 7]] },
  { family: 4, cells: [[3, 5], [3, 6], [3, 7], [3, 8], [4, 7]] },
  { family: 3, cells: [[6, 6], [6, 7], [7, 6], [7, 7], [7, 8]] },
  { family: 0, cells: [[4, 8], [5, 8], [5, 9], [5, 10], [6, 8]] },
  { family: 1, cells: [[1, 7], [2, 7], [2, 8], [2, 9], [2, 10]] },
  { family: 0, cells: [[0, 7], [0, 8], [1, 8], [1, 9], [1, 10]] },
  { family: 1, cells: [[0, 9], [0, 10], [0, 11]] },
  { family: 2, cells: [[1, 11], [2, 11], [3, 9], [3, 10], [3, 11]] },
  { family: 4, cells: [[6, 9], [6, 10], [7, 9], [7, 10], [7, 11]] },
  { family: 3, cells: [[4, 9], [4, 10], [4, 11], [5, 11], [6, 11]] },
]
