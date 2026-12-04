import { useRouter } from "expo-router";
import { EstadoVazio, Texto, Tela } from "@/ui";

/** Destino ainda não construído: tela vazia honesta (sem dado falso). A marca "em construção" aparece só em desenvolvimento. */
export function EmConstrucao({ titulo }: { titulo: string }) {
  return (
    <Tela>
      <Texto variante="titulo">{titulo}</Texto>
      <EstadoVazio titulo="Ainda não há nada aqui" descricao={__DEV__ ? "Em construção: esta área entra em uma das próximas fases." : "Esta área ainda não está disponível."} />
    </Tela>
  );
}

/** Módulo desligado para a escola, ou rota que não existe: mesmo texto, sem revelar qual. */
export function Indisponivel() {
  const r = useRouter();
  return (
    <Tela>
      <EstadoVazio titulo="Área indisponível" descricao="Ela não está ativa para a sua escola ou você não tem acesso." acao={{ rotulo: "Ir para o início", onPress: () => r.replace("/") }} />
    </Tela>
  );
}
