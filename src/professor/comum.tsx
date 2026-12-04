// Peças das telas do professor: aviso de rede, rodapé fixo, erro de escrita, carga de todas as páginas.
import type { ReactNode } from "react";
import { View } from "react-native";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { banco } from "@/offline/banco";
import { useOnline } from "@/offline/useOnline";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Superficie, Texto } from "@/ui";
import { motivoDePeriodoFechado } from "./regras";

/** Casas decimais da média na prévia. Vem do ambiente (padrão do dono: 1); o servidor é quem arredonda oficialmente. */
export const CASAS = Math.max(0, Math.min(3, Number(process.env.EXPO_PUBLIC_NOTA_CASAS ?? 1) || 1));

/** Sem rede: no celular o lançamento fica salvo no aparelho; no navegador (nada é guardado) o salvar fica desligado. */
export function AvisoSemRede() {
  const online = useOnline();
  if (online) return null;
  return (
    <Superficie tom="alt" accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Texto variante="corpoForte">Sem conexão</Texto>
      <Texto cor="textoSuave">{banco.persistente ? "Pode lançar chamada e notas normalmente: ficam salvas neste aparelho e vão para o servidor quando a internet voltar." : "Para lançar chamada e notas é preciso estar online. Você ainda pode olhar o que já abriu."}</Texto>
    </Superficie>
  );
}

/** Rodapé fixo da tela de lançamento: resumo à esquerda, ação à direita. Alvos ≥ 44 px vêm dos botões. */
export function Rodape({ children }: { children: ReactNode }) {
  const t = useTema();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: espaco.md, padding: espaco.md, borderTopWidth: 1, borderColor: t.borda, backgroundColor: t.superficie }}>
      {children}
    </View>
  );
}

/** Mensagem de erro de escrita; período fechado vira orientação (quem reabre), não só "409". */
export function erroDeEscrita(e: unknown): string {
  const msg = mensagemDeErro(e);
  return e instanceof ErroApi && (e.status === 409 || e.status === 422) && /fechad/i.test(msg) ? motivoDePeriodoFechado() : msg;
}

/** Junta todas as páginas de uma listagem paginada (turma tem dezenas de alunos, não milhares). */
export async function todasAsPaginas<T>(buscar: (pagina: number) => Promise<{ items?: T[] | null; total?: number }>): Promise<T[]> {
  const todos: T[] = [];
  for (let p = 1; p <= 20; p++) {
    const r = await buscar(p);
    const itens = r.items ?? [];
    todos.push(...itens);
    if (itens.length === 0 || todos.length >= (r.total ?? 0)) break;
  }
  return todos;
}
