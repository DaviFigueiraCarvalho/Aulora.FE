import { useLocalSearchParams } from "expo-router";
import { TurmaDetalhe } from "@/professor/Turma";

export default function TurmaRota() {
  const { id, disciplinaId, disc } = useLocalSearchParams<{ id: string; disciplinaId?: string; disc?: string }>();
  return <TurmaDetalhe id={Number(id)} disciplinaInicial={disciplinaId && disc ? { id: Number(disciplinaId), name: disc } : null} />;
}
