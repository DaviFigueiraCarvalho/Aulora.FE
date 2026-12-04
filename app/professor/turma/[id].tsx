import { useLocalSearchParams } from "expo-router";
import { TurmaDetalhe } from "@/professor/Turma";

export default function TurmaRota() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TurmaDetalhe id={Number(id)} />;
}
