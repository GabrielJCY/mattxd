// src/lib/grammars/simulacionGrammar.ts

export type SedeSim = "GLOBAL" | "TUM2" | "ILL3" | "ALM4";
export type HorizonteSim = 30 | 60 | 90 | 180;
export type RegimenDemanda = "NORMAL" | "ALTA_TEMPORADA" | "BAJA";
export type PoliticaInventario = "EOQ_OPTIMO" | "CONSERVADORA" | "JUST_IN_TIME";

export interface EscenarioSimAST {
  raw: string;
  sede: SedeSim;
  horizonteDias: HorizonteSim;
  regimen: RegimenDemanda;
  politica: PoliticaInventario;
}

export type ParseSimResult =
  | { valid: true; ast: EscenarioSimAST }
  | { valid: false; error: string };

export interface ResultadoSimulacion {
  diasSimulados: number;
  demandaTotalEstimada: number;
  ordenesReposicion: number;
  diasConQuiebre: number;
  nivelServicioPct: number;
  costoTotalProyectado: number;
  estadoRiesgo: "OPTIMO" | "PRECAUCION" | "CRITICO";
}

const SEDES: SedeSim[] = ["GLOBAL", "TUM2", "ILL3", "ALM4"];
const HORIZONTES: HorizonteSim[] = [30, 60, 90, 180];
const REGIMENES: RegimenDemanda[] = ["NORMAL", "ALTA_TEMPORADA", "BAJA"];
const POLITICAS: PoliticaInventario[] = ["EOQ_OPTIMO", "CONSERVADORA", "JUST_IN_TIME"];

/**
 * Parser formal para la Gramática G_SIM:
 * SIMULAR <Sede> HORIZONTE <Dias> DEMANDA <Regimen> POLITICA <Politica>
 */
export function parsearEscenarioSimulacion(input: string): ParseSimResult {
  const cadena = input.trim().toUpperCase();
  if (!cadena) {
    return { valid: false, error: "Error léxico: la instrucción de simulación está vacía." };
  }

  const tokens = cadena.split(/\s+/);
  if (tokens.length !== 8) {
    return {
      valid: false,
      error: `Error sintáctico: se esperaban 8 tokens en <EscenarioSim>, se recibieron ${tokens.length}.`,
    };
  }

  if (tokens[0] !== "SIMULAR") {
    return { valid: false, error: `Error sintáctico: debe iniciar con "SIMULAR", se encontró "${tokens[0]}".` };
  }

  const sede = tokens[1] as SedeSim;
  if (!SEDES.includes(sede)) {
    return { valid: false, error: `Error sintáctico: sede "${tokens[1]}" inválida. Use GLOBAL, TUM2, ILL3 o ALM4.` };
  }

  if (tokens[2] !== "HORIZONTE") {
    return { valid: false, error: `Error sintáctico: se esperaba "HORIZONTE", se encontró "${tokens[2]}".` };
  }

  const horizonte = Number.parseInt(tokens[3], 10) as HorizonteSim;
  if (!HORIZONTES.includes(horizonte)) {
    return { valid: false, error: `Error sintáctico: horizonte "${tokens[3]}" inválido. Use 30, 60, 90 o 180.` };
  }

  if (tokens[4] !== "DEMANDA") {
    return { valid: false, error: `Error sintáctico: se esperaba "DEMANDA", se encontró "${tokens[4]}".` };
  }

  const regimen = tokens[5] as RegimenDemanda;
  if (!REGIMENES.includes(regimen)) {
    return {
      valid: false,
      error: `Error sintáctico: régimen "${tokens[5]}" inválido. Use NORMAL, ALTA_TEMPORADA o BAJA.`,
    };
  }

  if (tokens[6] !== "POLITICA") {
    return { valid: false, error: `Error sintáctico: se esperaba "POLITICA", se encontró "${tokens[6]}".` };
  }

  const politica = tokens[7] as PoliticaInventario;
  if (!POLITICAS.includes(politica)) {
    return {
      valid: false,
      error: `Error sintáctico: política "${tokens[7]}" inválida. Use EOQ_OPTIMO, CONSERVADORA o JUST_IN_TIME.`,
    };
  }

  return {
    valid: true,
    ast: {
      raw: cadena,
      sede,
      horizonteDias: horizonte,
      regimen,
      politica,
    },
  };
}

/**
 * Motor determinista/estocástico reproducible de simulación de inventarios
 * basado en el Árbol Sintáctico (AST) validado por G_SIM.
 */
export function ejecutarSimulacionInventario(
  ast: EscenarioSimAST,
  params: {
    stockInicial: number;
    demandaDiariaBase: number;
    eoqBase: number;
    puntoReordenBase: number;
    costoPedido?: number;
    costoMantenimientoDiario?: number;
  }
): ResultadoSimulacion {
  const factorDemanda =
    ast.regimen === "ALTA_TEMPORADA" ? 1.45 : ast.regimen === "BAJA" ? 0.65 : 1.0;

  const factorLote =
    ast.politica === "CONSERVADORA" ? 1.35 : ast.politica === "JUST_IN_TIME" ? 0.6 : 1.0;

  const factorRop =
    ast.politica === "CONSERVADORA" ? 1.4 : ast.politica === "JUST_IN_TIME" ? 0.65 : 1.0;

  const qLote = Math.max(5, Math.round((params.eoqBase || 20) * factorLote));
  const rop = Math.max(2, Math.round((params.puntoReordenBase || 8) * factorRop));
  const costoOrden = params.costoPedido ?? 35;
  const costoMant = params.costoMantenimientoDiario ?? 0.15;

  let stock = Math.max(0, params.stockInicial);
  let demandaTotal = 0;
  let ordenes = 0;
  let diasQuiebre = 0;
  let costoTotal = 0;
  let pedidoEnTransito = 0;
  let diasParaEntrega = 0;

  for (let dia = 1; dia <= ast.horizonteDias; dia++) {
    // Recepción de pedido en tránsito (lead time = 2 días)
    if (pedidoEnTransito > 0) {
      diasParaEntrega--;
      if (diasParaEntrega <= 0) {
        stock += pedidoEnTransito;
        pedidoEnTransito = 0;
      }
    }

    // Variación diaria determinista sinusoidal + estacionalidad
    const oscilacion = 1 + 0.25 * Math.sin(dia * 0.7);
    const demandaDia = Math.max(
      1,
      Math.round(Math.max(1, params.demandaDiariaBase) * factorDemanda * oscilacion)
    );
    demandaTotal += demandaDia;

    if (stock >= demandaDia) {
      stock -= demandaDia;
    } else {
      stock = 0;
      diasQuiebre++;
    }

    // Política de reposición (Q, R)
    if (stock <= rop && pedidoEnTransito === 0) {
      pedidoEnTransito = qLote;
      diasParaEntrega = 2;
      ordenes++;
      costoTotal += costoOrden;
    }

    costoTotal += stock * costoMant;
  }

  const nivelServicioPct = Number(
    (((ast.horizonteDias - diasQuiebre) / ast.horizonteDias) * 100).toFixed(1)
  );

  const estadoRiesgo =
    nivelServicioPct >= 95 ? "OPTIMO" : nivelServicioPct >= 82 ? "PRECAUCION" : "CRITICO";

  return {
    diasSimulados: ast.horizonteDias,
    demandaTotalEstimada: demandaTotal,
    ordenesReposicion: ordenes,
    diasConQuiebre: diasQuiebre,
    nivelServicioPct,
    costoTotalProyectado: Number(costoTotal.toFixed(2)),
    estadoRiesgo,
  };
}