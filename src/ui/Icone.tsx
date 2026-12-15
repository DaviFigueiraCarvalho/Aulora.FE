import { MaterialIcons } from "@expo/vector-icons";
import { useTema } from "@/theme/ThemeProvider";

export type NomeIcone = React.ComponentProps<typeof MaterialIcons>["name"];

/** Ícone Material (mesmo conjunto do Google Fonts, empacotado no app: sem rede, sem CSP extra). Decorativo: o rótulo vive no texto ou no `accessibilityLabel` do botão. */
export function Icone({ name, size = 22, color }: { name: NomeIcone; size?: number; color?: string }) {
  const t = useTema();
  return <MaterialIcons name={name} size={size} color={color ?? t.texto} accessible={false} />;
}
