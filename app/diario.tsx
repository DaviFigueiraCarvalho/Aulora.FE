import { Stack } from "expo-router";
import { Diario } from "@/prototype/Diario";

export default function DiarioRota() {
  return (
    <>
      <Stack.Screen options={{ title: "Diário (protótipo)" }} />
      <Diario />
    </>
  );
}
