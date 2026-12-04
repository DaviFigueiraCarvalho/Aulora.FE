// Adaptador NATIVO: refresh token no armazenamento seguro (Keychain/Keystore); código da escola lembrado no aparelho.
import * as SecureStore from "expo-secure-store";

export const CLIENTE_WEB = false;
const REFRESH = "aulora.refresh";
const ESCOLA = "aulora.escola";

export const lerRefresh = () => SecureStore.getItemAsync(REFRESH);
export const gravarRefresh = (t: string | null) => (t ? SecureStore.setItemAsync(REFRESH, t) : SecureStore.deleteItemAsync(REFRESH));
export const lerEscolaSalva = () => SecureStore.getItemAsync(ESCOLA);
export const gravarEscolaSalva = (c: string | null) => (c ? SecureStore.setItemAsync(ESCOLA, c) : SecureStore.deleteItemAsync(ESCOLA));
/** No app a escola vem do código informado, nunca do host. */
export const escolaDoHost = (): string | null => null;
export const nomeDoDispositivo = (): string => "app";
