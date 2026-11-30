import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mensajeDeError } from "../comun/errores";
import { colores, espacio, radio, sombra, texto } from "../comun/tema";
import { Boton, Campo, Icono, MensajeError, Pantalla, Subrayado } from "../comun/ui";
import { Portada } from "./Portada";
import { useSesion } from "./AuthContext";
import { sinErrores, validarInicio, type ErroresFormulario } from "./validacion";

export function LoginScreen() {
  const { entrar } = useSesion();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    const e = validarInicio(correo, contrasena);
    setErrores(e);
    setError(null);
    if (!sinErrores(e)) return;
    setEnviando(true);
    try {
      await entrar(correo, contrasena);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla bordes={["bottom", "left", "right"]}>
      <Portada />
      <View style={s.tarjeta}>
        <View style={{ gap: espacio.s }}>
          <Text style={s.titulo} accessibilityRole="header">
            Iniciar sesión
          </Text>
          <Subrayado ancho={64} />
        </View>
        <Text style={s.ayuda}>Entra con tu correo para ver cuándo pasa el camión por tu colonia.</Text>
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
          etiqueta="Contraseña"
          icono="lock"
          value={contrasena}
          onChangeText={setContrasena}
          secureTextEntry
          autoComplete="password"
          onSubmitEditing={enviar}
          error={errores.contrasena}
        />
        {error && <MensajeError>{error}</MensajeError>}
        <Boton titulo="Entrar" icono="arrow-forward" onPress={enviar} cargando={enviando} />
        <View style={s.seguro}>
          <Icono nombre="privacy-tip" tamano={22} color={colores.primarioVivo} />
          <Text style={s.textoSeguro}>Solo usamos tu colonia, nunca tu ubicación</Text>
        </View>
      </View>
      <Text style={s.pregunta}>¿No tienes cuenta?</Text>
      <Boton titulo="Registrarse" icono="person-add" secundario onPress={() => router.push("/registro")} />
      <Pressable onPress={() => router.push("/privacidad")} accessibilityRole="link" style={s.enlacePrivacidad}>
        <Text style={s.textoPrivacidad}>Aviso de privacidad</Text>
      </Pressable>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  tarjeta: { backgroundColor: colores.tarjeta, borderRadius: radio.xl, padding: espacio.l, gap: espacio.m, marginTop: -espacio.s, ...sombra },
  titulo: { fontSize: 30, fontWeight: "800", color: colores.texto, letterSpacing: -0.5 },
  ayuda: { fontSize: texto.chico, color: colores.suave, lineHeight: 22 },
  seguro: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingTop: espacio.m, borderTopWidth: 1, borderTopColor: colores.borde },
  textoSeguro: { fontSize: texto.chico - 1, color: "#33443b" },
  enlacePrivacidad: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  textoPrivacidad: { color: colores.primario, fontSize: texto.chico, fontWeight: "700", textDecorationLine: "underline" },
  pregunta: { textAlign: "center", fontSize: texto.normal, color: colores.texto, marginTop: espacio.s },
});
