import { useLocalSearchParams } from "expo-router";
import { Mapao } from "@/mapao/Mapao";

export default function MapaoRota() {
  const { turmaId } = useLocalSearchParams<{ turmaId?: string }>();
  return <Mapao perfil="professor" turmaIdInicial={turmaId ? Number(turmaId) : undefined} />;
}
