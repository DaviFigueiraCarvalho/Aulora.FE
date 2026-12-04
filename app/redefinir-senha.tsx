import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Entrada } from "@/shell/Entrada";
import { FormSenha } from "@/seguranca/FormSenha";
import { Botao, EstadoErro, Texto } from "@/ui";

/** Destino do link do e-mail (`/redefinir-senha?token=...`). O token vai para a memória e sai da URL na hora. */
export default function RedefinirSenha() {
  const { token: param } = useLocalSearchParams<{ token?: string }>();
  const r = useRouter();
  const [token] = useState<string | null>(param ?? null); // fica só na memória
  const [feito, setFeito] = useState(false);
  useEffect(() => { if (param) r.setParams({ token: undefined }); }, [param, r]);
  return (
    <Entrada titulo="Criar nova senha">
      {feito ? (
        <>
          <Texto>Senha alterada. Entre com a nova senha.</Texto>
          <Botao rotulo="Ir para o login" onPress={() => r.replace("/login" as never)} />
        </>
      ) : token ? (
        <FormSenha modo={{ tipo: "token", token }} aoConcluir={() => setFeito(true)} />
      ) : (
        <>
          <EstadoErro titulo="Link incompleto" mensagem="Abra o link que enviamos por e-mail. Se ele expirou, peça outro." />
          <Botao rotulo="Voltar para o login" variante="secundario" onPress={() => r.replace("/login" as never)} />
        </>
      )}
    </Entrada>
  );
}
