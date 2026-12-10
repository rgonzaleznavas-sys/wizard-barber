import { Suspense } from "react";
import { AdminPanel } from "./AdminPanel";

export const metadata = { title: "Panel de citas" };

export default function AdminPage() {
  return (
    <Suspense>
      <AdminPanel />
    </Suspense>
  );
}
