import { useLocalSearchParams } from "expo-router";
import { Notas } from "@/professor/Notas";

export default function NotasRota() {
  const p = useLocalSearchParams<{ id: string; turmaId: string; disciplinaId: string; periodoId: string; esquemaId: string }>();
  return <Notas avaliacaoId={Number(p.id)} turmaId={Number(p.turmaId)} disciplinaId={Number(p.disciplinaId)} periodoId={Number(p.periodoId)} esquemaId={Number(p.esquemaId)} />;
}
