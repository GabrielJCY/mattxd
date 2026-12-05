// src/lib/grammars/skuGrammar.ts

export type CategoriaCodigo = 'POL' | 'CHA' | 'PAN' | 'CAM' | 'SUD' | 'ACC';
export type GeneroCodigo = 'H' | 'M' | 'U';
export type TallaCodigo = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'UN';
export type SedeCodigo = 'TUM2' | 'ILL3' | 'ALM4';

export interface ParsedSKU {
  raw: string;
  sku: string;
  categoria: CategoriaCodigo;
  genero: GeneroCodigo;
  color: string;
  talla: TallaCodigo;
  idModelo: number;
  sedeCodigo?: SedeCodigo;
  idSucursal?: number;
}

export type SkuValidationResult =
  | { valid: true; data: ParsedSKU }
  | { valid: false; error: string };

// Gramática Regular G_SKU: <CAT>-<GEN>-<COL3>-<TALLA>-<0000>[:<SEDE>]
const SKU_REGEX =
  /^(POL|CHA|PAN|CAM|SUD|ACC)-(H|M|U)-([A-Z]{3})-(XS|S|M|L|XL|UN)-(\d{4})(?::(TUM2|ILL3|ALM4))?$/;

const SEDE_MAP: Record<SedeCodigo, number> = {
  TUM2: 2,
  ILL3: 3,
  ALM4: 4,
};

export function validarCodigoQR(input: string): SkuValidationResult {
  const cadena = input.trim().toUpperCase();
  if (!cadena) {
    return { valid: false, error: 'Error léxico: cadena vacía.' };
  }

  const match = SKU_REGEX.exec(cadena);
  if (!match) {
    return {
      valid: false,
      error: `Error sintáctico en "${cadena}". Formato esperado: <CAT>-<GEN>-<COL3>-<TALLA>-<0000> (ej. CHA-H-NEG-M-0042).`,
    };
  }

  const [, cat, gen, color, talla, idStr, sede] = match;
  const sedeCodigo = sede as SedeCodigo | undefined;

  return {
    valid: true,
    data: {
      raw: cadena,
      sku: `${cat}-${gen}-${color}-${talla}-${idStr}`,
      categoria: cat as CategoriaCodigo,
      genero: gen as GeneroCodigo,
      color,
      talla: talla as TallaCodigo,
      idModelo: Number.parseInt(idStr, 10),
      sedeCodigo,
      idSucursal: sedeCodigo ? SEDE_MAP[sedeCodigo] : undefined,
    },
  };
}

export function generarSKU(params: {
  categoriaNombre: string;
  genero: string;
  color: string;
  talla: string;
  idModelo: number;
}): string {
  const catMap: Record<string, CategoriaCodigo> = {
    polera: 'POL',
    poleras: 'POL',
    chaqueta: 'CHA',
    chaquetas: 'CHA',
    pantalon: 'PAN',
    pantalones: 'PAN',
    camisa: 'CAM',
    camisas: 'CAM',
    sudadera: 'SUD',
    sudaderas: 'SUD',
  };

  const catNorm = params.categoriaNombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  const cat: CategoriaCodigo = catMap[catNorm] ?? 'ACC';

  const genUpper = params.genero.trim().toUpperCase();
  const gen: GeneroCodigo =
    genUpper.startsWith('H') ? 'H' : genUpper.startsWith('M') ? 'M' : 'U';

  const colorClean = params.color
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z]/g, '');
  const colorCode = (colorClean.slice(0, 3) || 'GEN').padEnd(3, 'X');

  const tallaUpper = params.talla.trim().toUpperCase() as TallaCodigo;
  const tallasValidas: TallaCodigo[] = ['XS', 'S', 'M', 'L', 'XL', 'UN'];
  const talla: TallaCodigo = tallasValidas.includes(tallaUpper) ? tallaUpper : 'UN';

  const idPadded = String(Math.max(0, Math.min(9999, params.idModelo))).padStart(4, '0');

  return `${cat}-${gen}-${colorCode}-${talla}-${idPadded}`;
}