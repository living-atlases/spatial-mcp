import { zipSync } from "fflate";
import { WGS84_PRJ } from "./shapefile-fixture.ts";

/**
 * A small ESRI BIL grid (EHdr: .bil, .hdr, .prj) zipped, in WGS84, the way environmental layers are uploaded.
 * Deliberately without a .tif: spatial-service has to make the GeoTIFF itself with its gdal, which is the part
 * that broke when the image had no gdal. Cell (row, col) holds row * 100 + col, row 0 at the top, so the
 * value at a point is known: see gridValueAt.
 */
export const GRID = { west: -5, north: 41, cell: 0.1, rows: 20, cols: 20, nodata: -9999 } as const;

export function gridValueAt(lat: number, lng: number): number {
  const row = Math.floor((GRID.north - lat) / GRID.cell);
  const col = Math.floor((lng - GRID.west) / GRID.cell);
  return row * 100 + col;
}

export function gridZip(base: string): Uint8Array {
  const { rows, cols, cell, west, north, nodata } = GRID;
  const data = new DataView(new ArrayBuffer(rows * cols * 4));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data.setFloat32((r * cols + c) * 4, r * 100 + c, true);
  const hdr = [
    "BYTEORDER I", "LAYOUT BIL", `NROWS ${rows}`, `NCOLS ${cols}`, "NBANDS 1", "NBITS 32",
    `BANDROWBYTES ${cols * 4}`, `TOTALROWBYTES ${cols * 4}`, "PIXELTYPE FLOAT",
    `ULXMAP ${west + cell / 2}`, `ULYMAP ${north - cell / 2}`, `XDIM ${cell}`, `YDIM ${cell}`, `NODATA ${nodata}`, "",
  ].join("\n");
  const enc = new TextEncoder();
  return zipSync({ [`${base}.bil`]: new Uint8Array(data.buffer), [`${base}.hdr`]: enc.encode(hdr), [`${base}.prj`]: enc.encode(WGS84_PRJ) });
}
