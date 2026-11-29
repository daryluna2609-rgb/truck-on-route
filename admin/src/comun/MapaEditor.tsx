import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMapEvents } from "react-leaflet";
import type { LatLng } from "./types";

const CENTRO_HUAUCHINANGO: [number, number] = [20.1753, -98.0525];

function Clics({ onClic }: { onClic: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onClic({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

interface Props {
  /** "trazo": cada clic agrega un punto; "punto": cada clic reemplaza el punto. */
  modo: "trazo" | "punto";
  puntos: LatLng[];
  onCambio: (puntos: LatLng[]) => void;
  referencias?: { location: LatLng; name: string }[];
}

/** Mapa con teselas de OpenStreetMap (sin costo) para dibujar trazos o marcar colonias. */
export function MapaEditor({ modo, puntos, onCambio, referencias = [] }: Props) {
  const centro: [number, number] = puntos[0] ? [puntos[0].lat, puntos[0].lng] : CENTRO_HUAUCHINANGO;

  return (
    <div>
      <MapContainer center={centro} zoom={15} className="mapa">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Clics onClic={(p) => onCambio(modo === "trazo" ? [...puntos, p] : [p])} />
        {referencias.map((r) => (
          <CircleMarker
            key={r.name}
            center={[r.location.lat, r.location.lng]}
            radius={7}
            pathOptions={{ color: "#555", fillOpacity: 0.6 }}
          />
        ))}
        {modo === "trazo" && puntos.length > 1 && (
          <Polyline positions={puntos.map((p) => [p.lat, p.lng])} pathOptions={{ color: "#1b5e20", weight: 5 }} />
        )}
        {puntos.map((p, i) => (
          <CircleMarker key={i} center={[p.lat, p.lng]} radius={5} pathOptions={{ color: "#0d47a1" }} />
        ))}
      </MapContainer>
      {modo === "trazo" && (
        <div className="acciones">
          <span>{puntos.length} puntos · haz clic en el mapa para agregar</span>
          <button type="button" className="secundario" onClick={() => onCambio(puntos.slice(0, -1))} disabled={!puntos.length}>
            Deshacer último
          </button>
          <button type="button" className="secundario" onClick={() => onCambio([])} disabled={!puntos.length}>
            Borrar trazo
          </button>
        </div>
      )}
    </div>
  );
}
