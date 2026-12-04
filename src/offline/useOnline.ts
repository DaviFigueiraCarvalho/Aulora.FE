import { useNetInfo } from "@react-native-community/netinfo";

/** `false` só quando o aparelho sabe que está sem rede (desconhecido conta como online). */
export function useOnline(): boolean {
  return useNetInfo().isConnected !== false;
}
