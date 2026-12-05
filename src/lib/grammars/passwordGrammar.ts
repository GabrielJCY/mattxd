// src/lib/grammars/passwordGrammar.ts

export interface ReglasPassword {
  enAlfabeto: boolean;
  longitudValida: boolean; // 6 <= n <= 16
  tieneMinuscula: boolean;
  tieneMayuscula: boolean;
  tieneDigito: boolean;
  tieneSimbolo: boolean;
  sinSecuenciasProhibidas: boolean; // No '123', 'abc', 'pass'
}

export interface ValidacionPasswordResult {
  valid: boolean;
  reglas: ReglasPassword;
  errores: string[];
}

// Alfabeto permitido Σ: a-z, A-Z, 0-9 y símbolos especiales ! @ # $ % &
const REGEX_ALFABETO = /^[a-zA-Z0-9!@#$%&]*$/;
const SECUENCIAS_PROHIBIDAS = ["123", "abc", "pass"];

/**
 * Evalúa si una cadena w pertenece al Lenguaje de Contraseñas Seguras S:
 * S = L* ∩ { cadenas de longitud 6..16 que cumplen las reglas de formación }
 */
export function validarPasswordFormal(password: string): ValidacionPasswordResult {
  const enAlfabeto = REGEX_ALFABETO.test(password);
  const longitudValida = password.length >= 6 && password.length <= 16;
  const tieneMinuscula = /[a-z]/.test(password);
  const tieneMayuscula = /[A-Z]/.test(password);
  const tieneDigito = /[0-9]/.test(password);
  const tieneSimbolo = /[!@#$%&]/.test(password);

  const lower = password.toLowerCase();
  const sinSecuenciasProhibidas = !SECUENCIAS_PROHIBIDAS.some((seq) => lower.includes(seq));

  const errores: string[] = [];
  if (!enAlfabeto) {
    errores.push("Contiene caracteres fuera del alfabeto permitido (use solo letras, números o ! @ # $ % &).");
  }
  if (!longitudValida) {
    errores.push("La longitud debe estar entre 6 y 16 caracteres.");
  }
  if (!tieneMinuscula) {
    errores.push("Debe incluir al menos 1 letra minúscula (a-z).");
  }
  if (!tieneMayuscula) {
    errores.push("Debe incluir al menos 1 letra mayúscula (A-Z).");
  }
  if (!tieneDigito) {
    errores.push("Debe incluir al menos 1 dígito (0-9).");
  }
  if (!tieneSimbolo) {
    errores.push("Debe incluir al menos 1 símbolo especial (! @ # $ % &).");
  }
  if (!sinSecuenciasProhibidas) {
    errores.push("No se permiten secuencias prohibidas ('123', 'abc', 'pass').");
  }

  return {
    valid: errores.length === 0,
    reglas: {
      enAlfabeto,
      longitudValida,
      tieneMinuscula,
      tieneMayuscula,
      tieneDigito,
      tieneSimbolo,
      sinSecuenciasProhibidas,
    },
    errores,
  };
}