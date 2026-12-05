import Link from "next/link";
import { ArrowLeft, Boxes, Calculator } from "lucide-react";
import { listarInventarioEoq } from "./actions";
import EoqClient from "./EoqClient";
import {
  parsearEscenarioSimulacion,
  ejecutarSimulacionInventario,
  SedeSim,
  HorizonteSim,
  RegimenDemanda,
  PoliticaInventario,
} from "@/src/lib/grammars/simulacionGrammar";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface Props {
  searchParams: Promise<{
    sede?: string;
    dias?: string;
    demanda?: string;
    politica?: string;
  }>;
}

export default async function InventarioEoqPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filas = await listarInventarioEoq();

  // Parámetros seleccionados desde los desplegables visuales
  const sedeSel = (sp.sede || "GLOBAL").toUpperCase() as SedeSim;
  const diasSel = (Number.parseInt(sp.dias || "30", 10) || 30) as HorizonteSim;
  const demandaSel = (sp.demanda || "NORMAL").toUpperCase() as RegimenDemanda;
  const politicaSel = (sp.politica || "EOQ_OPTIMO").toUpperCase() as PoliticaInventario;

  // Sentencia formal G_SIM generada a partir de la selección del usuario
  const sentenciaSim = `SIMULAR ${sedeSel} HORIZONTE ${diasSel} DEMANDA ${demandaSel} POLITICA ${politicaSel}`;
  const parseSim = parsearEscenarioSimulacion(sentenciaSim);

  // Agregación de parámetros reales desde listarInventarioEoq()
  const lista = Array.isArray(filas) ? filas : [];
  const filtradas =
    sedeSel === "GLOBAL"
      ? lista
      : lista.filter((f: any) => {
          const suc = String(f.sucursal || f.codigo_sucursal || f.id_sucursal || "").toUpperCase();
          if (sedeSel === "TUM2") return suc.includes("TUM") || suc === "2";
          if (sedeSel === "ILL3") return suc.includes("ILL") || suc === "3";
          if (sedeSel === "ALM4") return suc.includes("ALM") || suc === "4";
          return true;
        });

  const baseDatos = filtradas.length > 0 ? filtradas : lista;

  const stockInicial = baseDatos.reduce(
    (acc: number, f: any) => acc + Number(f.stock_actual ?? f.stock ?? f.cantidad ?? 0),
    0
  );
  const demandaDiariaBase = Math.max(
    1,
    Math.round(
      baseDatos.reduce(
        (acc: number, f: any) =>
          acc + Number(f.demanda_diaria ?? (Number(f.demanda_anual ?? 365) / 365)),
        0
      )
    )
  );
  const eoqBase = Math.max(
    10,
    Math.round(
      baseDatos.reduce((acc: number, f: any) => acc + Number(f.eoq ?? f.q_optimo ?? 20), 0) /
        Math.max(1, baseDatos.length)
    )
  );
  const puntoReordenBase = Math.max(
    4,
    Math.round(
      baseDatos.reduce((acc: number, f: any) => acc + Number(f.punto_reorden ?? f.rop ?? 8), 0) /
        Math.max(1, baseDatos.length)
    )
  );

  const resultadoSim = parseSim.valid
    ? ejecutarSimulacionInventario(parseSim.ast, {
        stockInicial: stockInicial || 40,
        demandaDiariaBase,
        eoqBase,
        puntoReordenBase,
      })
    : null;

  return (
    <main className="min-h-screen bg-[#F8F9FA] text-black p-4 md:p-10">
      <div className="max-w-7xl mx-auto">
        <Link href="/admin" className="inline-flex gap-2 items-center text-xs font-black uppercase tracking-widest mb-8 hover:underline">
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <header className="border-b-4 border-black pb-8 mb-8 flex flex-col sm:flex-row sm:justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-500">
              <Boxes size={16} /> Investigación Operativa II
            </p>
            <h1 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter mt-2">
              Inventario <span className="text-zinc-400">EOQ</span>
            </h1>
            <p className="text-zinc-500 text-sm mt-3">
              Política probabilística de revisión continua (Q, R), por variante y sucursal.
            </p>
          </div>
          <Calculator size={42} className="text-zinc-300" />
        </header>

        {/* SIMULADOR DE ESCENARIOS DE INVENTARIO (GRAMÁTICA FORMAL G_SIM) */}
        <section className="bg-white border-[3px] border-black p-6 mb-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-5">
            <div>
              <span className="bg-black text-white px-2.5 py-1 text-[9px] font-black uppercase tracking-widest">
                Simulación de Eventos Discretos // Gramática G_SIM
              </span>
              <h2 className="text-lg md:text-xl font-black uppercase italic tracking-tight mt-2">
                Proyección de Quiebres de Stock y Costos de Reposición
              </h2>
            </div>
            {parseSim.valid && (
              <span className="font-mono text-[10px] font-bold bg-zinc-100 border border-black px-3 py-1.5 text-zinc-700">
                Regla G_SIM: {parseSim.ast.raw}
              </span>
            )}
          </div>

          <form method="GET" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                1. Sede / Almacén
              </label>
              <select
                name="sede"
                defaultValue={sedeSel}
                className="bg-white border-2 border-black px-3 py-3 text-xs font-black uppercase outline-none"
              >
                <option value="GLOBAL">Toda la Red (GLOBAL)</option>
                <option value="TUM2">Sucursal Tumusla (TUM2)</option>
                <option value="ILL3">Sucursal Illampu (ILL3)</option>
                <option value="ALM4">Almacén Central (ALM4)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                2. Horizonte a Simular
              </label>
              <select
                name="dias"
                defaultValue={String(diasSel)}
                className="bg-white border-2 border-black px-3 py-3 text-xs font-black uppercase outline-none"
              >
                <option value="30">30 Días (1 Mes)</option>
                <option value="60">60 Días (2 Meses)</option>
                <option value="90">90 Días (Trimestre)</option>
                <option value="180">180 Días (Semestre)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                3. Escenario de Demanda
              </label>
              <select
                name="demanda"
                defaultValue={demandaSel}
                className="bg-white border-2 border-black px-3 py-3 text-xs font-black uppercase outline-none"
              >
                <option value="NORMAL">Demanda Normal (1.0x)</option>
                <option value="ALTA_TEMPORADA">Alta Temporada (+45%)</option>
                <option value="BAJA">Temporada Baja (-35%)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                4. Política de Pedido
              </label>
              <select
                name="politica"
                defaultValue={politicaSel}
                className="bg-white border-2 border-black px-3 py-3 text-xs font-black uppercase outline-none"
              >
                <option value="EOQ_OPTIMO">EOQ Óptimo (Equilibrado)</option>
                <option value="CONSERVADORA">Conservadora (Stock Extra)</option>
                <option value="JUST_IN_TIME">Just-In-Time (Lote Mínimo)</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full bg-black text-white py-3.5 px-5 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-zinc-800 transition-all border-2 border-black"
              >
                Ejecutar Simulación
              </button>
            </div>
          </form>

          {resultadoSim && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              <div className="bg-zinc-50 border-2 border-black p-4">
                <span className="block text-[8px] font-black uppercase text-zinc-400">Nivel de Servicio</span>
                <span
                  className={`text-xl font-black ${
                    resultadoSim.estadoRiesgo === "CRITICO"
                      ? "text-red-600"
                      : resultadoSim.estadoRiesgo === "PRECAUCION"
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {resultadoSim.nivelServicioPct}%
                </span>
                <span className="block text-[9px] font-bold text-zinc-500 mt-0.5">
                  Estado: {resultadoSim.estadoRiesgo}
                </span>
              </div>

              <div className="bg-zinc-50 border-2 border-black p-4">
                <span className="block text-[8px] font-black uppercase text-zinc-400">Días con Quiebre Stock</span>
                <span className="text-xl font-black">
                  {resultadoSim.diasConQuiebre} / {resultadoSim.diasSimulados} d.
                </span>
                <span className="block text-[9px] font-bold text-zinc-500 mt-0.5">
                  Demanda est.: {resultadoSim.demandaTotalEstimada} und.
                </span>
              </div>

              <div className="bg-zinc-50 border-2 border-black p-4">
                <span className="block text-[8px] font-black uppercase text-zinc-400">Órdenes de Compra</span>
                <span className="text-xl font-black">{resultadoSim.ordenesReposicion} pedidos</span>
                <span className="block text-[9px] font-bold text-zinc-500 mt-0.5">
                  Reposiciones disparadas
                </span>
              </div>

              <div className="bg-zinc-50 border-2 border-black p-4">
                <span className="block text-[8px] font-black uppercase text-zinc-400">Costo Logístico Est.</span>
                <span className="text-xl font-black">Bs {resultadoSim.costoTotalProyectado.toFixed(2)}</span>
                <span className="block text-[9px] font-bold text-zinc-500 mt-0.5">
                  Pedido + almacenamiento
                </span>
              </div>
            </div>
          )}
        </section>

        <EoqClient filas={filas} />
      </div>
    </main>
  );
}