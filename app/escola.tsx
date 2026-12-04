import { useState } from "react";
import { CLIENTE_WEB, escolaDoHost } from "@/auth/plataforma";
import { Entrada } from "@/shell/Entrada";
import { useEscola } from "@/escola/EscolaProvider";
import { Botao, Campo, EstadoErro, Texto } from "@/ui";

/** App: código da escola no primeiro acesso (lembrado depois). Web por subdomínio: só mostra a falha e o retry. */
export default function Escola() {
  const { status, erro, definirCodigo, tentarDeNovo } = useEscola();
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const porSubdominio = CLIENTE_WEB && escolaDoHost() !== null;
  return (
    <Entrada titulo={porSubdominio ? "Não abrimos a escola" : "Qual é a sua escola?"}>
      {erro ? <EstadoErro titulo="Escola não encontrada" mensagem={erro} onTentar={porSubdominio ? tentarDeNovo : undefined} /> : null}
      {porSubdominio ? null : (
        <>
          <Texto cor="textoSuave">Digite o código que a escola passou. Você só faz isso uma vez neste aparelho.</Texto>
          <Campo rotulo="Código da escola" value={codigo} onChangeText={setCodigo} autoCapitalize="none" autoCorrect={false} autoComplete="off"
            returnKeyType="go" onSubmitEditing={() => codigo.trim() && void go()} />
          <Botao rotulo="Continuar" carregando={enviando || status === "carregando"} desabilitado={!codigo.trim()} onPress={() => void go()} />
        </>
      )}
    </Entrada>
  );
  async function go() {
    setEnviando(true);
    try { await definirCodigo(codigo); } finally { setEnviando(false); }
  }
}
