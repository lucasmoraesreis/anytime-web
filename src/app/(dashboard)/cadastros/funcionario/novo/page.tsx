import { redirect } from "next/navigation";

// The "Novo Cadastro" link in the sidebar redirects to funcionario page
// which already has the "Novo Funcionário" button that opens a modal
export default function FuncionarioNovoPage() {
  redirect("/cadastros/funcionario");
}
