import { Button } from "@/shared/ui/Button";
import { signOutAction } from "../actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="secondary">
        Salir
      </Button>
    </form>
  );
}
