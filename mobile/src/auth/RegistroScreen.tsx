import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mensajeDeError } from "../comun/errores";
import { colores, espacio, radio, sombra, texto } from "../comun/tema";
import { Boton, Campo, MensajeError, Pantalla, Subrayado } from "../comun/ui";
import { Portada } from "./Portada";
import { useSesion } from "./AuthContext";
import { MIN_CONTRASENA, sinErrores, validarRegistro, type ErroresFormulario } from "./validacion";

export function RegistroScreen() {
  const { registrar } = useSesion();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    const e = validarRegistro(correo, contrasena, confirmacion, telefono);
    setErrores(e);
    setError(null);
    if (!sinErrores(e)) return;
    setEnviando(true);
    try {
      await registrar(correo, contrasena, { nombre, telefono });
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla bordes={["bottom", "left", "right"]}>
      <Portada ventajas={false} />
      <View style={s.tarjeta}>
        <View style={{ gap: espacio.s }}>
          <Text style={s.titulo} accessibilityRole="header">
            Crear cuenta
          </Text>
          <Subrayado ancho={64} />
        </View>
        <Text style={s.ayuda}>Después eliges tu colonia y te avisamos cuando el camión esté cerca.</Text>
        <Campo etiqueta="Nombre" icono="person" value={nombre} onChangeText={setNombre} autoCapitalize="words" autoComplete="name" maxLength={100} />
        <Campo
          etiqueta="Correo electrónico"
          icono="email"
          value={correo}
          onChangeText={setCorreo}
          placeholder="nombre@correo.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          error={errores.correo}
        />
        <Campo
          etiqueta="Teléfono (opcional)"
          icono="phone"
          value={telefono}
          onChangeText={setTelefono}
          placeholder="10 dígitos"
          keyboardType="phone-pad"
          autoComplete="tel"
          maxLength={18}
          error={errores.telefono}
        />
        <Campo
          etiqueta={`Contraseña (mínimo ${MIN_CONTRASENA} caracteres)`}
          icono="lock"
          value={contrasena}
          onChangeText={setContrasena}
          secureTextEntry
          autoComplete="new-password"
          error={errores.contrasena}
        />
        <Campo
          etiqueta="Repite la contraseña"
          icono="lock"
          value={confirmacion}
          onChangeText={setConfirmacion}
          secureTextEntry
          error={errores.confirmacion}
        />
        <Text style={s.legal}>
          Al registrarte aceptas que usemos tus datos como se explica en el{" "}
          <Text style={s.textoEnlace} onPress={() => router.push("/privacidad")} accessibilityRole="link">
            Aviso de privacidad
          </Text>
          .
        </Text>
        {error && <MensajeError>{error}</MensajeError>}
        <Boton titulo="Registrarme" icono="how-to-reg" onPress={enviar} cargando={enviando} />
        <Pressable onPress={() => router.back()} accessibilityRole="link" style={s.enlace}>
          <Text style={s.textoEnlace}>¿Ya tienes cuenta? Inicia sesión</Text>
        </Pressable>
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  tarjeta: { backgroundColor: colores.tarjeta, borderRadius: radio.xl, padding: espacio.l, gap: espacio.m, marginTop: -espacio.s, ...sombra },
  titulo: { fontSize: 30, fontWeight: "800", color: colores.texto, letterSpacing: -0.5 },
  ayuda: { fontSize: texto.chico, color: colores.suave, lineHeight: 22 },
  legal: { fontSize: texto.chico, color: colores.suave, lineHeight: 23 },
  enlace: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  textoEnlace: { color: colores.primario, fontSize: texto.normal, fontWeight: "700" },
});
