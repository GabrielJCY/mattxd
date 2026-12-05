// src/lib/grammars/colasGrammar.ts

export type IdCola = 'TUM2' | 'ILL3' | 'ALM4' | 'WEB';
export type DisciplinaCola = 'FIFO' | 'PRIORIDAD' | 'SJF';

export type DestinoCola =
  | { tipo: 'COLA'; idCola: IdCola }
  | { tipo: 'DESCARTE' }
  | { tipo: 'SALIDA' };

export type DerivacionCola =
  | { condicion: 'SIEMPRE'; destino: DestinoCola }
  | { condicion: 'SI_LLENA'; destino: DestinoCola }
  | null;

export interface ReglaColaAST {
  raw: string;
  idCola: IdCola;
  disciplina: DisciplinaCola;
  servidores: number; // parámetro c
  derivacion: DerivacionCola;
}

export type ParseColaResult =
  | { valid: true; ast: ReglaColaAST }
  | { valid: false; error: string };

export interface MetricasMMc {
  lambda: number; // tasa de llegada (clientes o pedidos / hora)
  mu: number; // tasa de servicio por servidor (atenciones / hora)
  c: number; // número de servidores (extraído del AST)
  rho: number; // utilización promedio ρ = λ / (c * μ)
  estable: boolean; // condición de estabilidad ρ < 1
  Lq: number; // longitud esperada en cola
  WqMinutos: number; // tiempo esperado en cola (en minutos)
  WMinutos: number; // tiempo total en el sistema (en minutos)
}

const COLAS_VALIDAS: IdCola[] = ['TUM2', 'ILL3', 'ALM4', 'WEB'];
const DISCIPLINAS_VALIDAS: DisciplinaCola[] = ['FIFO', 'PRIORIDAD', 'SJF'];

function parsearDestino(tokens: string[], idx: number): { destino: DestinoCola; nextIdx: number } | { error: string } {
  const tok = tokens[idx];
  if (!tok) {
    return { error: 'Error sintáctico: se esperaba un <Destino> (COLA <IdCola> | DESCARTE | SALIDA) después de "->".' };
  }

  if (tok === 'DESCARTE' || tok === 'SALIDA') {
    return { destino: { tipo: tok }, nextIdx: idx + 1 };
  }

  if (tok === 'COLA') {
    const idDest = tokens[idx + 1] as IdCola | undefined;
    if (!idDest || !COLAS_VALIDAS.includes(idDest)) {
      return {
        error: `Error sintáctico en destino: "${idDest || ''}" no es una cola válida. Use TUM2, ILL3, ALM4 o WEB.`,
      };
    }
    return { destino: { tipo: 'COLA', idCola: idDest }, nextIdx: idx + 2 };
  }

  return {
    error: `Error sintáctico: token inesperado "${tok}" en <Destino>. Se esperaba COLA, DESCARTE o SALIDA.`,
  };
}

/**
 * Parser descendente para la Gramática Libre de Contexto G_COLA:
 * COLA <IdCola> DISCIPLINA <Disciplina> SERVIDORES <EnteroPositivo> [<Derivacion>]
 */
export function parsearReglaCola(input: string): ParseColaResult {
  const cadena = input.trim().toUpperCase();
  if (!cadena) {
    return { valid: false, error: 'Error léxico: la regla de cola está vacía.' };
  }

  const tokens = cadena.split(/\s+/);

  // 1. 'COLA' <IdCola>
  if (tokens[0] !== 'COLA') {
    return { valid: false, error: `Error sintáctico: la regla debe iniciar con "COLA", se encontró "${tokens[0]}".` };
  }

  const idCola = tokens[1] as IdCola | undefined;
  if (!idCola || !COLAS_VALIDAS.includes(idCola)) {
    return {
      valid: false,
      error: `Error sintáctico: identificador de cola inválido "${tokens[1] || ''}". Use TUM2, ILL3, ALM4 o WEB.`,
    };
  }

  // 2. 'DISCIPLINA' <Disciplina>
  if (tokens[2] !== 'DISCIPLINA') {
    return {
      valid: false,
      error: `Error sintáctico: se esperaba la palabra clave "DISCIPLINA" en la posición 3, se encontró "${tokens[2] || 'FIN'}".`,
    };
  }

  const disciplina = tokens[3] as DisciplinaCola | undefined;
  if (!disciplina || !DISCIPLINAS_VALIDAS.includes(disciplina)) {
    return {
      valid: false,
      error: `Error sintáctico: disciplina "${tokens[3] || ''}" no permitida. Use FIFO, PRIORIDAD o SJF.`,
    };
  }

  // 3. 'SERVIDORES' <EnteroPositivo>
  if (tokens[4] !== 'SERVIDORES') {
    return {
      valid: false,
      error: `Error sintáctico: se esperaba "SERVIDORES" en la posición 5, se encontró "${tokens[4] || 'FIN'}".`,
    };
  }

  const servRaw = tokens[5];
  if (!servRaw || !/^[1-9]\d*$/.test(servRaw)) {
    return {
      valid: false,
      error: `Error sintáctico: cantidad de servidores inválida "${servRaw || ''}". Debe ser un entero positivo >= 1.`,
    };
  }
  const servidores = Number.parseInt(servRaw, 10);

  // 4. <Derivacion> -> '->' <Destino> | 'SI_LLENA' '->' <Destino> | ε
  if (tokens.length === 6) {
    return {
      valid: true,
      ast: { raw: cadena, idCola, disciplina, servidores, derivacion: null },
    };
  }

  let condicion: 'SIEMPRE' | 'SI_LLENA' = 'SIEMPRE';
  let cursor = 6;

  if (tokens[cursor] === 'SI_LLENA') {
    condicion = 'SI_LLENA';
    cursor++;
  }

  if (tokens[cursor] !== '->') {
    return {
      valid: false,
      error: `Error sintáctico: se esperaba "->" o "SI_LLENA ->" en <Derivacion>, se encontró "${tokens[cursor] || 'FIN'}".`,
    };
  }
  cursor++;

  const destRes = parsearDestino(tokens, cursor);
  if ('error' in destRes) {
    return { valid: false, error: destRes.error };
  }

  if (destRes.nextIdx !== tokens.length) {
    return {
      valid: false,
      error: `Error sintáctico: tokens sobrantes al final de la regla ("${tokens.slice(destRes.nextIdx).join(' ')}").`,
    };
  }

  return {
    valid: true,
    ast: {
      raw: cadena,
      idCola,
      disciplina,
      servidores,
      derivacion: { condicion, destino: destRes.destino },
    },
  };
}

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

/**
 * Motor analítico de colas M/M/c (Erlang-C):
 * Separa la sintaxis del AST de los parámetros estadísticos (λ, μ).
 */
export function calcularMetricasMMc(lambda: number, mu: number, c: number): MetricasMMc {
  const rho = lambda / (c * mu);

  if (lambda <= 0 || mu <= 0 || rho >= 1) {
    return {
      lambda,
      mu,
      c,
      rho,
      estable: rho < 1 && mu > 0,
      Lq: rho >= 1 ? Infinity : 0,
      WqMinutos: rho >= 1 ? Infinity : 0,
      WMinutos: rho >= 1 ? Infinity : mu > 0 ? 60 / mu : Infinity,
    };
  }

  const a = lambda / mu; // tráfico ofrecido (Erlangs)
  let sum = 0;
  for (let n = 0; n < c; n++) {
    sum += Math.pow(a, n) / factorial(n);
  }
  const termC = Math.pow(a, c) / (factorial(c) * (1 - rho));
  const P0 = 1 / (sum + termC);

  // Probabilidad de espera (Fórmula C de Erlang)
  const Pwait = termC * P0;
  const Lq = (Pwait * rho) / (1 - rho);
  const WqHoras = Lq / lambda;
  const WHoras = WqHoras + 1 / mu;

  return {
    lambda,
    mu,
    c,
    rho,
    estable: true,
    Lq,
    WqMinutos: WqHoras * 60,
    WMinutos: WHoras * 60,
  };
}