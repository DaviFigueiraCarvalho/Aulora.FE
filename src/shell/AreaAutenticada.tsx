import type { ReactNode } from "react";
import { View } from "react-native";
import type { Perfil } from "@/auth/permissoes";
import { useUsuario } from "@/auth/sessao";
import { TrocarSenhaObrigatoria } from "@/seguranca/TrocarSenha";
import { RotaProtegida } from "@/auth/RotaProtegida";
import { ConfigProvider } from "@/config/ConfigProvider";
import { useTema } from "@/theme/ThemeProvider";
import { Bloqueio } from "./Bloqueio";
import { Cabecalho } from "./Cabecalho";

/** Casca comum dos perfis: protege por perfil, carrega capacidades/configurações, bloqueio opcional, cabeçalho. */
function Conteudo({ children, aoMenu }: { children: ReactNode; aoMenu?: () => void }) {
  const t = useTema();
  if (useUsuario().trocarSenha) return <TrocarSenhaObrigatoria />;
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
  return <RotaProtegida perfil={perfil}><Conteudo aoMenu={aoMenu}>{children}</Conteudo></RotaProtegida>;
}
