import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import type { Perfil } from "@/auth/permissoes";
import { useUsuario } from "@/auth/sessao";
import { iniciar } from "@/offline/motor";
import { TrocarSenhaObrigatoria } from "@/seguranca/TrocarSenha";
import { RotaProtegida } from "@/auth/RotaProtegida";
import { ConfigProvider } from "@/config/ConfigProvider";
import { useTema } from "@/theme/ThemeProvider";
import { Bloqueio } from "./Bloqueio";
import { Cabecalho } from "./Cabecalho";

/** Casca comum dos perfis: protege por perfil, carrega capacidades/configurações, bloqueio opcional, cabeçalho. */
function Conteudo({ children, aoMenu, perfil }: { children: ReactNode; aoMenu?: () => void; perfil: Perfil }) {
  const t = useTema();
  const u = useUsuario();
  // Fila offline só para o professor: liga ao entrar e recupera o que ficou pendente.
  useEffect(() => { if (perfil === "professor" && u.userId && !u.trocarSenha) void iniciar(u.userId); }, [perfil, u.userId, u.trocarSenha]);
  if (u.trocarSenha) return <TrocarSenhaObrigatoria />;
  return (
    <ConfigProvider>
      <Bloqueio>
        <View style={{ flex: 1, backgroundColor: t.fundo }}>
          <Cabecalho aoMenu={aoMenu} />
          {children}
        </View>
      </Bloqueio>
    </ConfigProvider>
  );
}

export function AreaAutenticada({ perfil, children, aoMenu }: { perfil: Perfil; children: ReactNode; aoMenu?: () => void }) {
  return <RotaProtegida perfil={perfil}><Conteudo aoMenu={aoMenu} perfil={perfil}>{children}</Conteudo></RotaProtegida>;
}
