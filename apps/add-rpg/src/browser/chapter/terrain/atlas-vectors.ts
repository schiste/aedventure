export type Linework = {
  roads: number[][]
  rivers: number[][]
  coast: number[][]
  lineDeltaMetres?: number
}

// The atlas compiler has already snapped the three line layers to 25 m.
// Undo only their lossless transport encoding, in place before indexing.
// Raw snapshots omit the flag and remain valid, including on a second read.
export function restoreVectors(atlas: Linework) {
  const scale = atlas.lineDeltaMetres
  if (scale === undefined) return
  if (scale !== 25) throw Error("Unknown atlas units")
  for (const layer of [atlas.roads, atlas.rivers, atlas.coast]) {
    for (const line of layer) {
      if (line.length < 4 || line.length % 2 !== 0) throw Error("Incomplete atlas line")
      for (let i = 0; i < line.length; i++) {
        const d = line[i]
        if (!Number.isSafeInteger(d)) throw Error("Invalid atlas coordinate")
        line[i] = d * scale + (i >= 2 ? line[i - 2] : 0)
      }
    }
  }
  delete atlas.lineDeltaMetres
}
