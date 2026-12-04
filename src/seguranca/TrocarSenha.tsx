import { Entrada } from "@/shell/Entrada";
import { gestor } from "@/auth/sessao";
import { Botao, Texto } from "@/ui";
import { FormSenha } from "./FormSenha";

/** Primeiro acesso após reset administrativo: a senha provisória só serve para trocar de senha. */
export function TrocarSenhaObrigatoria() {
  return (
    <Entrada titulo="Defina uma nova senha">
      <Texto cor="textoSuave">A senha que você recebeu é provisória. Escolha uma só sua para continuar.</Texto>
      <FormSenha modo={{ tipo: "atual" }} aoConcluir={() => void gestor.recarregarUsuario()} />
      <Botao rotulo="Sair" variante="fantasma" onPress={() => void gestor.sair()} />
    </Entrada>
  );
}
