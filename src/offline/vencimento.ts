// Ao abrir o app: cache de leitura vencido (14 dias sem sincronizar) é apagado. Lançamentos não enviados NUNCA são apagados por prazo.
import { apagarSeVencido as apagarTudoSeVencido, DIAS_SEM_SINCRONIZAR } from "@/seguranca/cofre";
import { banco } from "./banco";
import { temPendentes } from "./motor";
export { DIAS_SEM_SINCRONIZAR };

export async function apagarSeVencido(agora = Date.now()): Promise<boolean> {
  if (!banco.persistente) return false;
  if (!(await temPendentes().catch(() => true))) return apagarTudoSeVencido(agora);
  // há lançamentos esperando envio: só a leitura vai embora (se vencida); a fila e a chave ficam
  const ultima = await banco.metaLer("ultimaSync");
  if (ultima !== null && agora - Number(ultima) > DIAS_SEM_SINCRONIZAR * 86_400_000) { await banco.limparLeitura(); return true; }
  return false;
}
