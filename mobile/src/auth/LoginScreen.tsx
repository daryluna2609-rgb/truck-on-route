import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { mensajeDeError } from "../comun/errores";
import { colores, espacio, radio, sombra, texto } from "../comun/tema";
import { Boton, Campo, MensajeError, Pantalla } from "../comun/ui";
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
    <Pantalla bordes={["top", "bottom", "left", "right"]}>
      <Portada titulo="Bienvenido" subtitulo="Entérate cuándo pasa el camión de la basura por tu colonia." />
      <View style={s.tarjeta}>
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
        <Boton titulo="Iniciar sesión" icono="login" onPress={enviar} cargando={enviando} />
      </View>
      <Text style={s.pregunta}>¿No tienes cuenta?</Text>
      <Boton titulo="Registrarse" icono="person-add" secundario onPress={() => router.push("/registro")} />
    </Pantalla>
  );
}

const s = StyleSheet.create({
  tarjeta: { backgroundColor: colores.tarjeta, borderRadius: radio.xl, padding: espacio.l, gap: espacio.m, ...sombra },
  pregunta: { textAlign: "center", fontSize: texto.normal, color: colores.texto, marginTop: espacio.s },
});
