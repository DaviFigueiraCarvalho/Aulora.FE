import { Redirect, Stack } from "expo-router";
import { Galeria } from "@/dev/Galeria";

// Só em desenvolvimento: em produção a rota redireciona e o bundle não a exibe.
export default function GaleriaRota() {
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <>
      <Stack.Screen options={{ title: "Galeria de componentes" }} />
      <Galeria />
    </>
  );
}
