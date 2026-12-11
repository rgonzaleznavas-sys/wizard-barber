import { Suspense } from "react";
import { NewPassword } from "./NewPassword";

export const metadata = { title: "Nueva contraseña" };

export default function NuevaClavePage() {
  return (
    <Suspense>
      <NewPassword />
    </Suspense>
  );
}
