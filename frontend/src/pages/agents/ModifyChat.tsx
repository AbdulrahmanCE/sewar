import { useParams } from "react-router-dom";
import { SenaiyChat } from "@/components/agents/SenaiyChat";
import { useApp } from "@/contexts/AppContext";

export default function ModifyChat() {
  const { id = "" } = useParams();
  const { t } = useApp();
  return <SenaiyChat title={t("ag_modify_title")} backTo={`/agents/${id}`} />;
}
