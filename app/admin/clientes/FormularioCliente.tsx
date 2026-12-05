"use client";

import { useState } from "react";
import { saveCliente } from "./actions";
import { validarPasswordFormal } from "@/src/lib/grammars/passwordGrammar";
import { Eye, EyeOff, Check, X } from "lucide-react";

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
  const [mensaje, setMensaje] = useState("");
  const [esExito, setEsExito] = useState(false);

  // Estados controlados para evitar que se borren los datos cuando hay un error
  const [nombre, setNombre] = useState(cliente?.nombre || "");
  const [apellido, setApellido] = useState(cliente?.apellido || "");
  const [correo, setCorreo] = useState(cliente?.correo || "");
  const [telefono, setTelefono] = useState(cliente?.telefono || "");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);

  const evalPassword = validarPasswordFormal(password);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensaje("");
    setEsExito(false);

    // Validación formal del lenguaje de contraseñas S (obligatoria al crear o si se edita)
    if (!cliente || password.length > 0) {
      const checkPass = validarPasswordFormal(password);
      if (!checkPass.valid) {
        setMensaje(`CONTRASEÑA INVÁLIDA (w ∉ S): ${checkPass.errores[0]}`);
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
    formData.append("password", password);

    const res = await saveCliente(formData);

    setLoading(false);
    if (res.success) {
      setEsExito(true);
      setMensaje(
        cliente
          ? "¡DATOS ACTUALIZADOS CORRECTAMENTE!"
          : "¡CLIENTE REGISTRADO EXITOSAMENTE!"
      );

      // Solo limpiamos los campos si se creó exitosamente
      if (!cliente) {
        setNombre("");
        setApellido("");
        setCorreo("");
        setTelefono("");
        setPassword("");
      }
    } else {
      setEsExito(false);
      setMensaje(res.message || "HUBO UN ERROR EN EL PROCESO.");
    }
  }

  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm max-w-2xl mx-auto">
      <form id="cliente-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* NOMBRE */}
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-2 italic">
              Nombre
            </label>
            <input
              name="nombre"
              required
              type="text"
              minLength={2}
              maxLength={80}
              pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+"
              title="Solo se permiten letras y espacios (entre 2 y 80 caracteres)"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="EJ: JUAN"
              className="w-full bg-gray-50 border-none py-4 px-6 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-xs uppercase transition-all"
            />
          </div>

          {/* APELLIDO */}
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-2">
              Apellido
            </label>
            <input
              name="apellido"
              type="text"
              required
              minLength={2}
              maxLength={80}
              pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+"
              title="Solo se permiten letras y espacios (entre 2 y 80 caracteres)"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              placeholder="EJ: PEREZ"
              className="w-full bg-gray-50 border-none py-4 px-6 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-xs uppercase transition-all"
            />
          </div>
        </div>

        {/* CORREO */}
        <div>
          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-2">
            Correo Electrónico
          </label>
          <input
            name="correo"
            required
            type="email"
            maxLength={254}
            title="Introduce un correo electrónico válido"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="JUAN@MATT.BO"
            className="w-full bg-gray-50 border-none py-4 px-6 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-xs lowercase transition-all"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* TELÉFONO */}
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-2 italic">
              Teléfono / WhatsApp
            </label>
            <input
              name="telefono"
              type="tel"
              inputMode="numeric"
              required
              minLength={7}
              maxLength={15}
              pattern="[0-9]{7,15}"
              title="Solo se permiten números, entre 7 y 15 dígitos, sin espacios ni símbolos"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="70000000"
              className="w-full bg-gray-50 border-none py-4 px-6 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-xs transition-all"
            />
          </div>

          {/* PASSWORD CON BOTÓN VER/OCULTAR */}
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-2 italic">
              {cliente ? "Nueva Contraseña" : "Contraseña Temporal"}
            </label>
            <div className="relative">
              <input
                name="password"
                required={!cliente}
                type={verPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  cliente ? "DEJAR EN BLANCO PARA MANTENER" : "Ej: Matt2026!"
                }
                className="w-full bg-gray-50 border-none py-4 pl-6 pr-12 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-xs transition-all"
              />
              <button
                type="button"
                onClick={() => setVerPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
                title={verPassword ? "Ocultar contraseña" : "Ver contraseña"}
              >
                {verPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* PANEL EN VIVO DE TEORÍA DE LENGUAJES (w ∈ S) */}
        {password.length > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-700">
                Validación Formal de Contraseña (w ∈ S)
              </span>
              <span
                className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                  evalPassword.valid
                    ? "bg-green-100 text-green-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {evalPassword.valid ? "Cadena Válida" : "Incompleta"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
              <ReglaItem
                ok={evalPassword.reglas.enAlfabeto}
                texto="Alfabeto Σ (letras, números, ! @ # $ % &)"
              />
              <ReglaItem
                ok={evalPassword.reglas.longitudValida}
                texto={`Longitud 6–16 (actual: ${password.length})`}
              />
              <ReglaItem
                ok={
                  evalPassword.reglas.tieneMinuscula &&
                  evalPassword.reglas.tieneMayuscula
                }
                texto="1 minúscula (a-z) y 1 mayúscula (A-Z)"
              />
              <ReglaItem
                ok={
                  evalPassword.reglas.tieneDigito &&
                  evalPassword.reglas.tieneSimbolo
                }
                texto="1 dígito (0-9) y 1 símbolo (!@#$%&)"
              />
              <div className="sm:col-span-2">
                <ReglaItem
                  ok={evalPassword.reglas.sinSecuenciasProhibidas}
                  texto="Sin secuencias prohibidas ('123', 'abc', 'pass')"
                />
              </div>
            </div>
          </div>
        )}

        {mensaje && (
          <p
            className={`text-[10px] font-black text-center uppercase tracking-widest italic ${
              esExito ? "text-green-600" : "text-red-500"
            }`}
          >
            {mensaje}
          </p>
        )}

        <button
          disabled={loading}
          type="submit"
          className="w-full bg-black text-white py-5 rounded-3xl font-black text-[11px] uppercase tracking-[0.3em] hover:bg-gray-800 transition-all active:scale-95 disabled:opacity-50 shadow-xl shadow-gray-100"
        >
          {loading
            ? "PROCESANDO..."
            : cliente
            ? "GUARDAR CAMBIOS"
            : "CONFIRMAR REGISTRO"}
        </button>
      </form>
    </div>
  );
}

function ReglaItem({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <div
      className={`flex items-center gap-1.5 text-[10px] font-bold transition-colors ${
        ok ? "text-green-600" : "text-gray-400"
      }`}
    >
      {ok ? (
        <Check size={13} className="shrink-0 text-green-600" />
      ) : (
        <X size={13} className="shrink-0 text-gray-300" />
      )}
      <span>{texto}</span>
    </div>
  );
}