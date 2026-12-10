import { Suspense } from "react";
import { BookingFlow } from "./BookingFlow";

export const metadata = { title: "Reservar cita" };

export default function ReservarPage() {
  return (
    <Suspense>
      <BookingFlow />
    </Suspense>
  );
}
