import { useLocalSearchParams } from "expo-router";
import { Chamada } from "@/professor/Chamada";

export default function AulaRota() {
  const p = useLocalSearchParams<{ id: string; turmaId: string; data: string; nome?: string; disc?: string }>();
  return <Chamada aulaId={Number(p.id)} turmaId={Number(p.turmaId)} data={p.data ?? ""} turmaNome={p.nome} disciplina={p.disc} />;
}
