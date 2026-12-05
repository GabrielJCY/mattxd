"use client";

import { useState } from "react";
import { saveCliente } from "../actions";
import { validarPasswordFormal } from "@/src/lib/grammars/passwordGrammar";
import { 
  Plus,
  Phone, 
  Lock, 
  CheckCircle2, 
  AlertTriangle,
  Loader2,
  Save,
  ChevronLeft,
  Check,
  X,
  Eye,
  EyeOff
} from "lucide-react";
import Link from "next/link";

interface FormularioClienteProps {
  cliente?: {
    id_cliente: number;
    nombre: string;
    apellido: string;
    correo: string;
    telefono: string;
  };
}

export default function FormularioCliente({ cliente }: FormularioClienteProps) {
  const [loading, setLoading] = useState(false);

  // Estados controlados para que NO se borre nada si ocurre un error
  const [nombre, setNombre] = useState(cliente?.nombre || "");
  const [apellido, setApellido] = useState(cliente?.apellido || "");
  const [correo, setCorreo] = useState(cliente?.correo || "");
  const [telefono, setTelefono] = useState(cliente?.telefono || "");
  const [passwordVal, setPasswordVal] = useState("");
  const [verPassword, setVerPassword] = useState(false);

  const [mensaje, setMensaje] = useState<{ texto: string; tipo: "success" | "error" | null }>({
    texto: "",
    tipo: null,
  });

  const evalPassword = validarPasswordFormal(passwordVal);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // Evita que React/Next limpie los inputs al enviar
    setMensaje({ texto: "", tipo: null });

    // Validar con la gramática formal S: obligatorio al crear o si se cambia en edición
    if (!cliente || passwordVal.length > 0) {
      const checkPass = validarPasswordFormal(passwordVal);
      if (!checkPass.valid) {
        setMensaje({
          texto: `CONTRASEÑA INVÁLIDA (w ∉ S): ${checkPass.errores[0].toUpperCase()}`,
          tipo: "error",
        });
        return;
      }
    }

    setLoading(true);

    const formData = new FormData();
    if (cliente) formData.append("id_cliente", String(cliente.id_cliente));
    formData.append("nombre", nombre);
    formData.append("apellido", apellido);
    formData.append("correo", correo);
    formData.append("telefono", telefono);
    formData.append("password", passwordVal);

    const res = await saveCliente(formData);

    setLoading(false);
    if (res.success) {
      setMensaje({ 
        texto: cliente ? "REGISTRO ACTUALIZADO" : "ALTA COMPLETADA", 
        tipo: "success" 
      });

      // Solo limpiamos cuando el guardado fue exitoso
      if (!cliente) {
        setNombre("");
        setApellido("");
        setCorreo("");
        setTelefono("");
        setPasswordVal("");
      }
    } else {
      setMensaje({ 
        texto: res.message || "ERROR DEL SERVIDOR", 
        tipo: "error" 
      });
    }
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white flex items-center justify-center p-6">
      
      <div className="w-full max-w-lg space-y-12">
        
        {/* ENCABEZADO MINIMALISTA */}
        <header className="border-b-[3px] border-black pb-8">
          <Link href="/admin/clientes" className="inline-flex items-center gap-2 group mb-6">
            <div className="border border-black p-1 group-hover:bg-black group-hover:text-white transition-all">
               <ChevronLeft size={14} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-black transition-colors">Volver</span>
          </Link>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-3 bg-black text-white px-4 py-1.5">
               <Plus size={16} strokeWidth={3} />
               <span className="text-[10px] font-black uppercase tracking-[0.4em]">CRM Audit v1.0</span>
            </div>
            <h1 className="text-5xl font-black uppercase tracking-tighter leading-none italic">
              {cliente ? "Editar" : "Alta de"} <span className="text-slate-200 not-italic">Cliente</span>
            </h1>
          </div>
        </header>

        {/* ESTRUCTURA DEL FORMULARIO */}
        <form id="cliente-form" onSubmit={handleSubmit} className="space-y-6">
          
          <div className="bg-white border-2 border-black p-10 space-y-6 shadow-[16px_16px_0px_0px_rgba(0,0,0,1)]">
            
            {/* FILA 1: NOMBRE Y APELLIDO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                   1.1 Nombre
                </label>
                <input 
                  name="nombre" 
                  required 
                  type="text" 
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="EJ: JUAN"
                  className="w-full bg-slate-50 p-4 border border-slate-200 outline-none focus:bg-white focus:border-black font-black text-xs uppercase transition-all placeholder:text-slate-300 placeholder:font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                   1.2 Apellido
                </label>
                <input 
                  name="apellido" 
                  type="text" 
                  value={apellido}
                  onChange={(e) => setApellido(e.target.value)}
                  placeholder="EJ: PEREZ"
                  className="w-full bg-slate-50 p-4 border border-slate-200 outline-none focus:bg-white focus:border-black font-black text-xs uppercase transition-all placeholder:text-slate-300 placeholder:font-mono"
                />
              </div>
            </div>

            {/* FILA 2: CORREO */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                 2.1 Email Institucional
              </label>
              <input 
                name="correo" 
                required 
                type="email" 
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="CLIENTE@MATT.BO"
                className="w-full bg-slate-50 p-4 border border-slate-200 outline-none focus:bg-white focus:border-black font-black text-xs lowercase transition-all placeholder:text-slate-300 placeholder:font-mono"
              />
            </div>

            {/* FILA 3: TELÉFONO Y PASS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                   <Phone size={10} /> 3.1 Contacto
                </label>
                <input 
                  name="telefono" 
                  type="text" 
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="71234567"
                  className="w-full bg-slate-50 p-4 border border-slate-200 outline-none focus:bg-white focus:border-black font-black text-xs transition-all placeholder:text-slate-300 placeholder:font-mono"
                />
              </div>

              <div className="space-y-1 relative">
                <label className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                   <Lock size={10} /> 3.2 Contraseña
                </label>
                <div className="relative">
                  <input 
                    name="password" 
                    required={!cliente} 
                    type={verPassword ? "text" : "password"}
                    value={passwordVal}
                    onChange={(e) => setPasswordVal(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 p-4 pr-11 border border-slate-200 outline-none focus:bg-white focus:border-black font-mono font-black text-xs transition-all placeholder:text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => setVerPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-black transition-colors p-1"
                    title={verPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {verPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* VALIDACIÓN FORMAL DEL LENGUAJE DE CONTRASEÑAS (S = L* ∩ {6 ≤ |w| ≤ 16}) */}
            {passwordVal.length > 0 && (
              <div className="bg-slate-50 border-2 border-black p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <span className="text-[9px] font-black uppercase tracking-widest text-black">
                    Teoría de Lenguajes // Validación w ∈ S
                  </span>
                  <span
                    className={`text-[9px] font-black uppercase px-2 py-0.5 ${
                      evalPassword.valid
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-500 text-black"
                    }`}
                  >
                    {evalPassword.valid ? "Cadena Válida" : "Incompleta"}
                  </span>
                </div>

                <div className="space-y-1 pt-1">
                  <ReglaPasswordItem
                    ok={evalPassword.reglas.enAlfabeto}
                    texto="Alfabeto Σ permitido (a-z, A-Z, 0-9, ! @ # $ % &)"
                  />
                  <ReglaPasswordItem
                    ok={evalPassword.reglas.longitudValida}
                    texto={`Longitud 6 ≤ n ≤ 16 (actual: ${passwordVal.length})`}
                  />
                  <ReglaPasswordItem
                    ok={evalPassword.reglas.tieneMinuscula && evalPassword.reglas.tieneMayuscula}
                    texto="Al menos 1 minúscula (a-z) y 1 mayúscula (A-Z)"
                  />
                  <ReglaPasswordItem
                    ok={evalPassword.reglas.tieneDigito && evalPassword.reglas.tieneSimbolo}
                    texto="Al menos 1 dígito (0-9) y 1 símbolo (! @ # $ % &)"
                  />
                  <ReglaPasswordItem
                    ok={evalPassword.reglas.sinSecuenciasProhibidas}
                    texto="Sin secuencias prohibidas ('123', 'abc', 'pass')"
                  />
                </div>
              </div>
            )}
          </div>

          {/* MENSAJES DE ESTADO */}
          {mensaje.texto && (
            <div className={`p-4 border-2 flex items-center justify-center gap-3 transition-all animate-in fade-in duration-300 ${
              mensaje.tipo === 'success' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-red-50 border-red-500 text-red-700'
            }`}>
              {mensaje.tipo === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <p className="text-[10px] font-black uppercase tracking-widest">
                {mensaje.texto}
              </p>
            </div>
          )}

          {/* BOTÓN "FLOTANTE" */}
          <div className="pt-6">
            <button 
              disabled={loading}
              type="submit"
              className="w-full group relative bg-black text-white p-6 border border-black hover:shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] hover:bg-white hover:text-black transition-all duration-300 disabled:opacity-50"
            >
              <div className="flex items-center justify-center gap-3 font-black text-[11px] uppercase tracking-[0.4em]">
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span className="animate-pulse">Sincronizando...</span>
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    {cliente ? "Guardar Cambios" : "Confirmar Alta"}
                  </>
                )}
              </div>
            </button>
          </div>

        </form>

        <footer className="text-center text-[10px] text-slate-300 font-black uppercase tracking-[0.3em] italic">
          Matt Bolivia | Secure Database Terminal v2.1
        </footer>
      </div>
    </div>
  );
}

function ReglaPasswordItem({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <div className={`flex items-center gap-2 text-[10px] font-bold transition-colors ${ok ? "text-emerald-700" : "text-slate-400"}`}>
      {ok ? <Check size={13} className="text-emerald-600 shrink-0" /> : <X size={13} className="text-slate-300 shrink-0" />}
      <span>{texto}</span>
    </div>
  );
}