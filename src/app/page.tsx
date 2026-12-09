import { redirect } from "next/navigation";

// La raiz lleva a /hoy; proxy.ts redirige a /entrar si no hay sesion.
export default function Home() {
  redirect("/hoy");
}
