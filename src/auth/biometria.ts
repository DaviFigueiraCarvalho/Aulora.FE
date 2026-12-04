// Bloqueio local OPCIONAL (conveniência): protege o app aberto; a sessão de verdade continua no servidor.
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";

const CHAVE = "aulora.bloqueio";
export async function biometriaDisponivel(): Promise<boolean> {
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}
export const bloqueioAtivo = async () => (await SecureStore.getItemAsync(CHAVE)) === "1";
export const definirBloqueio = (v: boolean) => (v ? SecureStore.setItemAsync(CHAVE, "1") : SecureStore.deleteItemAsync(CHAVE));
export async function desbloquear(): Promise<boolean> {
  const r = await LocalAuthentication.authenticateAsync({ promptMessage: "Desbloquear o Aulora", cancelLabel: "Cancelar" });
  return r.success;
}
