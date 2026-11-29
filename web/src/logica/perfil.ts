export interface Perfil {
  nombre: string | null;
  telefono: string | null;
}

export type ResultadoPerfil = { ok: true; value: Perfil } | { ok: false; error: string };

export const NOMBRE_MAX = 100;

/**
 * Valida lo que el usuario escribe en su perfil. Los dos campos son opcionales: vacío se
 * guarda como null. El teléfono acepta espacios, guiones, paréntesis y +52, y se guarda
 * con solo sus 10 dígitos.
 */
export function validarPerfil(cuerpo: unknown): ResultadoPerfil {
  const datos = (cuerpo ?? {}) as Record<string, unknown>;
  const nombre = String(datos.nombre ?? "").trim().replace(/\s+/g, " ");
  if (nombre.length > NOMBRE_MAX) return { ok: false, error: `El nombre puede tener hasta ${NOMBRE_MAX} letras.` };

  let telefono = String(datos.telefono ?? "").replace(/[\s\-().]/g, "");
  if (telefono.startsWith("+52")) telefono = telefono.slice(3);
  if (telefono && !/^\d{10}$/.test(telefono)) {
    return { ok: false, error: "Escribe un teléfono de 10 dígitos, por ejemplo 776 123 4567." };
  }
  return { ok: true, value: { nombre: nombre || null, telefono: telefono || null } };
}
