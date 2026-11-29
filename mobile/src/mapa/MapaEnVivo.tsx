import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView as WebViewBase } from "react-native-webview";
import type { AndroidWebViewProps, IOSWebViewProps } from "react-native-webview/lib/WebViewTypes";

// Los tipos de react-native-webview 14 unen también las props de Windows, y con los tipos de
// React Native 0.88 esa unión queda en `never`. La app solo corre en Android e iOS.
type WebView = WebViewBase;
const WebView = WebViewBase as unknown as ComponentType<AndroidWebViewProps & IOSWebViewProps & { ref?: Ref<WebView> }>;
import { API_URL } from "../comun/api";
import { colores, radio } from "../comun/tema";
import type { EnVivo, Ruta } from "../comun/types";
import { useAhora } from "../comun/useAhora";
import { useConexion } from "../comun/useConexion";
import { estadoUbicacion } from "./frescura";

/**
 * Mapa con el trazo de la ruta, la colonia del usuario y el camión. Usa Leaflet con
 * OpenStreetMap (sin costo y sin API key, igual que el panel web) dentro de un WebView.
 * No pide ni muestra la ubicación del teléfono (Principio V): la zona del usuario es la
 * colonia que eligió.
 */
export function MapaEnVivo({ ruta, enVivo, miColoniaId }: { ruta: Ruta; enVivo: EnVivo | null; miColoniaId: string | null }) {
  const ahora = useAhora();
  const conectado = useConexion();
  const web = useRef<WebView>(null);
  const [listo, setListo] = useState(false);
  const [fallo, setFallo] = useState(false);
  const ubicacion = enVivo?.activo ? enVivo.ubicacion : null;
  const vigente = estadoUbicacion(ubicacion ? new Date(ubicacion.registrada) : null, ahora, conectado).tipo === "actualizada";

  // El HTML solo cambia si cambia la ruta o la colonia; el camión se actualiza aparte.
  const html = useMemo(() => paginaMapa(ruta, miColoniaId), [ruta, miColoniaId]);

  // El mapa sigue al camión mientras la ubicación esté vigente.
  useEffect(() => {
    if (!listo) return;
    const datos = ubicacion ? { lat: ubicacion.lat, lng: ubicacion.lng, vigente } : null;
    web.current?.injectJavaScript(`window.moverCamion(${JSON.stringify(datos)}); true;`);
  }, [listo, ubicacion?.lat, ubicacion?.lng, vigente]);

  return (
    <View style={s.contenedor} accessibilityLabel="Mapa de la ruta y del camión">
      <WebView
        ref={web}
        // El origen da a OpenStreetMap un Referer válido, como pide su política de uso.
        source={{ html, baseUrl: API_URL }}
        originWhitelist={["*"]}
        onMessage={(e) => e.nativeEvent.data === "listo" && setListo(true)}
        onError={() => setFallo(true)}
        scrollEnabled={false}
        style={{ backgroundColor: colores.gris }}
      />
      {fallo && (
        <View style={s.fallo}>
          <Text style={s.textoLeyenda}>No pudimos cargar el mapa. Revisa tu internet.</Text>
        </View>
      )}
      <View style={s.leyenda} pointerEvents="none">
        <Text style={s.textoLeyenda}>🟠 Tu colonia   🟢 Colonias   🚛 Camión</Text>
      </View>
    </View>
  );
}

/** Página de Leaflet con la ruta y las colonias; expone window.moverCamion(). */
function paginaMapa(ruta: Ruta, miColoniaId: string | null): string {
  const datos = {
    trazo: ruta.trazo.map((p) => [p.lat, p.lng]),
    colonias: ruta.colonias.map((c) => ({
      lat: c.lat,
      lng: c.lng,
      nombre: c.id === miColoniaId ? `${c.nombre} (tu colonia)` : c.nombre,
      mia: c.id === miColoniaId,
    })),
    color: colores.primario,
    colorCamion: colores.camion,
  };
  // Evita que un nombre con "</script>" cierre la etiqueta.
  const json = JSON.stringify(datos).replace(/</g, "\\u003c");
  return `<!doctype html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #mapa { margin: 0; height: 100%; }
  .camion { font-size: 22px; line-height: 34px; text-align: center; border-radius: 50%; border: 3px solid #fff; }
</style>
</head><body>
<div id="mapa"></div>
<script>
  var d = ${json};
  var mapa = L.map("mapa", { zoomControl: true, attributionControl: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap",
  }).addTo(mapa);
  var linea = L.polyline(d.trazo, { color: d.color, weight: 6 }).addTo(mapa);
  mapa.fitBounds(linea.getBounds(), { padding: [24, 24] });
  d.colonias.forEach(function (c) {
    L.circleMarker([c.lat, c.lng], {
      radius: c.mia ? 11 : 8,
      color: "#fff",
      weight: 2,
      fillColor: c.mia ? "#f57c00" : "#2e7d32",
      fillOpacity: 1,
    }).bindPopup(c.nombre).addTo(mapa);
  });
  var camion = null;
  window.moverCamion = function (u) {
    if (!u) { if (camion) { mapa.removeLayer(camion); camion = null; } return; }
    var icono = L.divIcon({
      className: "",
      html: '<div class="camion" style="background:' + (u.vigente ? d.colorCamion : "#888") + ';opacity:' + (u.vigente ? 1 : 0.55) + '">🚛</div>',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });
    if (!camion) camion = L.marker([u.lat, u.lng], { icon: icono }).bindPopup(u.vigente ? "Camión" : "Camión (ubicación no actualizada)").addTo(mapa);
    else { camion.setLatLng([u.lat, u.lng]); camion.setIcon(icono); }
    if (u.vigente) mapa.panTo([u.lat, u.lng], { animate: true, duration: 0.8 });
  };
  window.ReactNativeWebView.postMessage("listo");
</script>
</body></html>`;
}

const s = StyleSheet.create({
  contenedor: { height: 380, borderRadius: radio.l, overflow: "hidden", borderWidth: 1, borderColor: colores.borde },
  leyenda: {
    position: "absolute",
    left: 10,
    bottom: 10,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  fallo: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colores.gris,
    padding: 16,
  },
  textoLeyenda: { fontSize: 14, fontWeight: "600", color: colores.texto },
});
