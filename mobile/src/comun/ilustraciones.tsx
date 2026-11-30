import { View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

// Las mismas ilustraciones del panel de administración (web/public/js/ilustraciones.js),
// dibujadas con react-native-svg. Son decorativas: no las lee el lector de pantalla.

/** Camión recolector: cabina blanca, caja verde con el símbolo de reciclaje. */
export function Camion({ ancho = 260, cara = false }: { ancho?: number; cara?: boolean }) {
  return (
    <Svg width={ancho} height={(ancho * 170) / 280} viewBox="0 0 280 170" accessible={false}>
      <Ellipse cx={150} cy={158} rx={130} ry={9} fill="#000" opacity={0.12} />
      {/* caja */}
      <Path d="M112 30h128q14 0 18 12l10 74H112z" fill="#2fae4f" />
      <Path d="M112 30h128q14 0 18 12l3 22H112z" fill="#46c766" />
      <Path d="M118 116h150v14H118z" fill="#1f8c3c" />
      <G transform="translate(190 76)" fill="#fff" opacity={0.95}>
        {[0, 120, 240].map((g) => (
          <G key={g} transform={`rotate(${g})`}>
            <Path d="M-10 -14 L2 -14 L9 -2 L4 1 L-1 -8 L-7 -8 Z" />
            <Path d="M12 -6 L4 4 L15 4 Z" />
          </G>
        ))}
      </G>
      {/* cabina */}
      <Path d="M30 56q2-16 18-18h58q8 0 8 8v84H26z" fill="#fff" />
      <Path d="M38 50q2-6 9-6h50q5 0 5 5v30H34z" fill="#9fd4f2" />
      <Path d="M40 52q2-4 7-4h22l-14 28H36z" fill="#d6eefb" opacity={0.8} />
      <Rect x={20} y={96} width={94} height={22} rx={4} fill="#eef1f0" />
      <Rect x={28} y={102} width={44} height={10} rx={3} fill="#c3cbc7" />
      <Rect x={16} y={84} width={10} height={12} rx={3} fill="#ffd34d" />
      {cara && (
        <G>
          <Circle cx={52} cy={78} r={5} fill="#1d2b24" />
          <Circle cx={76} cy={78} r={5} fill="#1d2b24" />
          <Circle cx={53.5} cy={76.5} r={1.6} fill="#fff" />
          <Circle cx={77.5} cy={76.5} r={1.6} fill="#fff" />
          <Path d="M56 92q8 7 16 0" stroke="#1d2b24" strokeWidth={3} fill="#e84a4a" strokeLinecap="round" />
        </G>
      )}
      {/* llantas */}
      {[64, 182, 228].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={134} r={20} fill="#26302b" />
          <Circle cx={x} cy={134} r={9} fill="#b9c2bd" />
        </G>
      ))}
    </Svg>
  );
}

function Arbol({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Rect x={-3} y={10} width={6} height={26} rx={2} fill="#7a5a3a" />
      <Circle cx={0} cy={0} r={20} fill="#4cb860" />
      <Circle cx={-9} cy={8} r={13} fill="#3aa54e" />
      <Circle cx={8} cy={-6} r={10} fill="#6cd27c" />
    </G>
  );
}

/** Camión con árboles para la tarjeta de bienvenida. */
export function EscenaBienvenida({ alto = 150 }: { alto?: number }) {
  return (
    <View style={{ height: alto, justifyContent: "flex-end", alignItems: "center" }} accessible={false}>
      <Svg width="100%" height={alto} viewBox="0 0 380 200" preserveAspectRatio="xMidYMax slice" style={{ position: "absolute" }}>
        <Ellipse cx={190} cy={205} rx={230} ry={42} fill="#d8f3df" />
        <Arbol x={44} y={140} s={0.9} />
        <Arbol x={336} y={128} s={1.15} />
      </Svg>
      <Camion ancho={alto * 1.35} />
    </View>
  );
}

/** Camión en la carretera con árboles, para la portada de acceso. */
export function EscenaCarretera({ alto = 170 }: { alto?: number }) {
  return (
    <View style={{ height: alto }} accessible={false}>
      <Svg width="100%" height={alto} viewBox="0 0 420 220" preserveAspectRatio="xMidYMax slice" style={{ position: "absolute" }}>
        <Path d="M0 150q120-40 220-20t200-10v100H0z" fill="#3aa54e" />
        <Path d="M60 220q90-80 360-70v30q-250-5-300 40z" fill="#3b4a46" />
        <Path d="M110 214q90-62 310-58" stroke="#fff" strokeWidth={3} strokeDasharray="16 12" fill="none" />
        <Arbol x={36} y={132} />
        <Arbol x={380} y={108} s={0.9} />
        <Arbol x={300} y={112} s={0.7} />
      </Svg>
      <View style={{ position: "absolute", left: "18%", bottom: alto * 0.2 }}>
        <Camion ancho={alto * 0.9} />
      </View>
    </View>
  );
}

/** Camión sonriente dentro de un círculo verde claro: "ningún camión activo". */
export function CamionDescansando({ tamano = 150 }: { tamano?: number }) {
  return (
    <View style={{ width: tamano, height: tamano, alignItems: "center", justifyContent: "center" }} accessible={false}>
      <View
        style={{
          position: "absolute",
          width: tamano,
          height: tamano,
          borderRadius: tamano / 2,
          backgroundColor: "#e6f7eb",
        }}
      />
      <Camion ancho={tamano} cara />
    </View>
  );
}

/** Línea decorativa de "tendencia" de las tarjetas de indicadores del panel. */
export function Tendencia({ color, ancho = 52 }: { color: string; ancho?: number }) {
  return (
    <Svg width={ancho} height={(ancho * 24) / 60} viewBox="0 0 60 24" accessible={false}>
      <Path d="M2 18c6 0 8-9 15-9s8 8 15 8 10-13 26-14" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}
