import NetInfo from "@react-native-community/netinfo";
import { useEffect, useState } from "react";

/** true mientras haya internet; se asume conectado hasta saber lo contrario. */
export function useConexion(): boolean {
  const [conectado, setConectado] = useState(true);
  useEffect(
    () => NetInfo.addEventListener((e) => setConectado(e.isConnected !== false && e.isInternetReachable !== false)),
    [],
  );
  return conectado;
}
