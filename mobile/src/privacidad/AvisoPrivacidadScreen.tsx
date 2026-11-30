import type { ReactNode } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { colores, espacio, type TonoCirculo } from "../comun/tema";
import { Dato, IconoCirculo, Pantalla, Subrayado, Tarjeta, Texto, type NombreIcono } from "../comun/ui";

/**
 * Aviso de privacidad integral. Describe solo lo que la app y el servidor hacen de verdad
 * (ver database/mysql/*.sql, web/src/push.ts y mobile/src/mapa/MapaEnVivo.tsx); si algo de
 * eso cambia, hay que actualizar este texto y la fecha.
 *
 * Los datos del responsable se configuran en mobile/.env.local para no mostrar datos
 * inventados (igual que el contacto de Ayuda).
 */
const RESPONSABLE = process.env.EXPO_PUBLIC_PRIVACIDAD_RESPONSABLE;
const DOMICILIO = process.env.EXPO_PUBLIC_PRIVACIDAD_DOMICILIO;
const CORREO = process.env.EXPO_PUBLIC_PRIVACIDAD_CORREO || process.env.EXPO_PUBLIC_SOPORTE_CORREO;

export const FECHA_AVISO = "29 de noviembre de 2026";

type Punto = { icono: NombreIcono; texto: string };

function Bloque({ icono, tono, titulo, children }: { icono: NombreIcono; tono: TonoCirculo; titulo: string; children: ReactNode }) {
  return (
    <Tarjeta>
      <View style={s.cabeza}>
        <IconoCirculo icono={icono} tono={tono} tamano={48} />
        <Text style={s.titulo} accessibilityRole="header">
          {titulo}
        </Text>
      </View>
      {children}
    </Tarjeta>
  );
}

function Lista({ puntos }: { puntos: Punto[] }) {
  return (
    <View style={{ gap: espacio.s }}>
      {puntos.map((p) => (
        <View key={p.texto} style={s.punto}>
          <Text style={s.vineta} accessible={false}>
            •
          </Text>
          <Texto estilo={{ flex: 1 }}>{p.texto}</Texto>
        </View>
      ))}
    </View>
  );
}

export function AvisoPrivacidadScreen() {
  return (
    <Pantalla bordes={["bottom", "left", "right"]}>
      <View style={{ gap: espacio.s }}>
        <Text style={s.grande} accessibilityRole="header">
          Aviso de privacidad
        </Text>
        <Subrayado ancho={72} />
        <Texto suave>
          Aquí te explicamos qué datos tuyos usa Truck on Route, para qué y cómo puedes controlarlos. Última actualización: {FECHA_AVISO}.
        </Texto>
      </View>

      <Bloque icono="account-balance" tono="verde" titulo="¿Quién cuida tus datos?">
        {RESPONSABLE ? (
          <>
            <Texto>
              <Text style={s.fuerte}>{RESPONSABLE}</Text> es responsable de tus datos personales en Truck on Route, el servicio
              para consultar la recolección de basura en Huauchinango, Puebla.
            </Texto>
            {DOMICILIO && <Dato tono="ambar" icono="place" titulo="Domicilio" valor={DOMICILIO} />}
          </>
        ) : (
          <View style={s.pendiente}>
            <Texto estilo={{ color: colores.aviso, fontWeight: "700" }}>
              Datos del responsable pendientes de publicar.
            </Texto>
            <Texto estilo={{ color: colores.aviso }}>
              Mientras tanto, para cualquier duda sobre tus datos usa el contacto de esta pantalla o de Ayuda.
            </Texto>
          </View>
        )}
        {CORREO && (
          <Pressable onPress={() => Linking.openURL(`mailto:${CORREO}`)} accessibilityRole="link">
            <Dato tono="morado" icono="email" titulo="Contacto de privacidad" valor={CORREO} />
          </Pressable>
        )}
      </Bloque>

      <Bloque icono="badge" tono="azul" titulo="¿Qué datos usamos?">
        <Text style={s.subtitulo}>Para tu cuenta</Text>
        <Lista
          puntos={[
            { icono: "email", texto: "Tu correo electrónico, para que entres a la app." },
            { icono: "lock", texto: "Tu contraseña. Solo guardamos una huella cifrada: nadie, ni nosotros, puede leerla." },
            { icono: "person", texto: "Tu nombre y teléfono, solo si tú decides escribirlos (son opcionales)." },
          ]}
        />
        <Text style={s.subtitulo}>Para darte el servicio</Text>
        <Lista
          puntos={[
            { icono: "location-on", texto: "La colonia que eliges como la tuya." },
            { icono: "notifications", texto: "Si quieres recibir avisos o no." },
            { icono: "phone-android", texto: "Un identificador de notificaciones de tu teléfono, solo si activas los avisos." },
          ]}
        />
        <View style={s.nunca}>
          <Texto estilo={{ fontWeight: "700", color: colores.primarioOscuro }}>Lo que nunca pedimos</Texto>
          <Texto>
            La ubicación de tu teléfono, datos bancarios ni datos sensibles (como salud, religión u origen). La app sabe dónde vives
            solo por la colonia que tú eliges.
          </Texto>
        </View>
      </Bloque>

      <Bloque icono="task-alt" tono="verde" titulo="¿Para qué los usamos?">
        <Lista
          puntos={[
            { icono: "login", texto: "Crear tu cuenta y mantenerla protegida." },
            { icono: "schedule", texto: "Decirte cuándo pasa el camión por tu colonia y cuánto falta para que llegue." },
            { icono: "notifications-active", texto: "Mandarte un aviso cuando el camión esté cerca, si tú lo activas." },
          ]}
        />
        <Texto suave>No usamos tus datos para publicidad ni para ningún otro fin, y no los vendemos.</Texto>
      </Bloque>

      <Bloque icono="share" tono="morado" titulo="¿Con quién se comparten?">
        <Texto>No vendemos ni prestamos tus datos. Para que la app funcione usamos estos servicios técnicos:</Texto>
        <Lista
          puntos={[
            {
              icono: "notifications",
              texto:
                "Servicio de notificaciones de Expo (Estados Unidos): recibe el identificador de notificaciones de tu teléfono y el texto del aviso, solo para entregártelo.",
            },
            {
              icono: "map",
              texto:
                "Servidores de mapas (OpenStreetMap y unpkg): al mostrar el mapa, tu teléfono descarga de ellos las imágenes del mapa, y por eso ven la dirección de internet (IP) de tu conexión.",
            },
          ]}
        />
        <Texto suave>Solo entregaríamos tus datos a una autoridad si la ley nos obliga.</Texto>
      </Bloque>

      <Bloque icono="tune" tono="ambar" titulo="Tus derechos y cómo usarlos">
        <Texto>
          Puedes pedir <Text style={s.fuerte}>ver</Text> tus datos, <Text style={s.fuerte}>corregirlos</Text>,{" "}
          <Text style={s.fuerte}>borrarlos</Text> u <Text style={s.fuerte}>oponerte</Text> a que los usemos (derechos ARCO).
        </Texto>
        <Lista
          puntos={[
            { icono: "edit", texto: "Corregir tu nombre o teléfono: en Perfil → Editar perfil." },
            { icono: "edit-location-alt", texto: "Cambiar tu colonia: en Mi colonia." },
            { icono: "notifications-off", texto: "Dejar de recibir avisos: apágalos en Mi colonia cuando quieras." },
            { icono: "delete", texto: "Ver todos tus datos o borrar tu cuenta: escríbenos al contacto de privacidad." },
          ]}
        />
      </Bloque>

      <Bloque icono="shield" tono="rojo" titulo="Cuánto tiempo y cómo los protegemos">
        <Texto>
          Guardamos tus datos mientras tengas tu cuenta. Si pides borrarla, eliminamos tu correo, nombre, teléfono, colonia y el
          identificador de notificaciones.
        </Texto>
        <Texto>
          Tu contraseña se guarda cifrada y tu sesión se protege con una firma digital. Solo el personal que administra el servicio
          puede entrar al sistema.
        </Texto>
      </Bloque>

      <Bloque icono="update" tono="azul" titulo="Cambios a este aviso">
        <Texto>Si cambiamos este aviso, lo publicaremos en esta misma pantalla con la nueva fecha de actualización.</Texto>
      </Bloque>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  grande: { fontSize: 30, fontWeight: "800", color: colores.texto, letterSpacing: -0.5 },
  cabeza: { flexDirection: "row", alignItems: "center", gap: espacio.m, marginBottom: espacio.xs },
  titulo: { flex: 1, fontSize: 20, fontWeight: "800", color: colores.texto },
  subtitulo: { fontSize: 16, fontWeight: "800", color: colores.primario, marginTop: espacio.xs },
  fuerte: { fontWeight: "800" },
  punto: { flexDirection: "row", gap: espacio.s },
  vineta: { fontSize: 18, lineHeight: 25, color: colores.primarioVivo, fontWeight: "800" },
  nunca: { backgroundColor: colores.primarioClaro, borderRadius: 14, padding: espacio.m, gap: espacio.xs, marginTop: espacio.xs },
  pendiente: { backgroundColor: colores.fondoAviso, borderRadius: 14, padding: espacio.m, gap: espacio.xs },
});
