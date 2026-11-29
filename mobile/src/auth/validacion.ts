export const MIN_CONTRASENA = 8;

export interface ErroresFormulario {
  correo?: string;
  contrasena?: string;
  confirmacion?: string;
  telefono?: string;
}

/** Misma regla que el servidor (web/src/logica/perfil.ts): vacío o 10 dígitos. */
export function errorTelefono(telefono: string): string | undefined {
  let t = telefono.replace(/[\s\-().]/g, "");
  if (t.startsWith("+52")) t = t.slice(3);
  return t && !/^\d{10}$/.test(t) ? "Escribe un teléfono de 10 dígitos, por ejemplo 776 123 4567." : undefined;
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarInicio(correo: string, contrasena: string): ErroresFormulario {
  const e: ErroresFormulario = {};
  if (!CORREO.test(correo.trim())) e.correo = "Escribe un correo válido, por ejemplo nombre@correo.com.";
  if (contrasena.length === 0) e.contrasena = "Escribe tu contraseña.";
  return e;
}

export function validarRegistro(
  correo: string,
  contrasena: string,
  confirmacion: string,
  telefono = "",
): ErroresFormulario {
  const e = validarInicio(correo, contrasena);
  if (contrasena.length < MIN_CONTRASENA) {
    e.contrasena = `La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres.`;
  }
  if (confirmacion !== contrasena) e.confirmacion = "Las contraseñas no coinciden.";
  const tel = errorTelefono(telefono);
  if (tel) e.telefono = tel;
  return e;
}

export function sinErrores(e: ErroresFormulario): boolean {
  return Object.keys(e).length === 0;
}
