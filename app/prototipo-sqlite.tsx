import { Stack } from "expo-router";
import { SqliteTeste } from "@/prototype/SqliteTeste";

export default function PrototipoSqlite() {
  return (
    <>
      <Stack.Screen options={{ title: "Banco local (protótipo)" }} />
      <SqliteTeste />
    </>
  );
}
