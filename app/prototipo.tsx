import { Stack } from "expo-router";
import { Mapao } from "@/prototype/Mapao";

export default function Prototipo() {
  return (
    <>
      <Stack.Screen options={{ title: "Mapão (protótipo)" }} />
      <Mapao />
    </>
  );
}
