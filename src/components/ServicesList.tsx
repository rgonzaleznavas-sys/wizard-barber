"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listServices } from "@/lib/api";
import { formatPrice } from "@/lib/datetime";
import type { Service } from "@/lib/types";

export function ServicesList() {
  const [services, setServices] = useState<Service[] | null>(null);

  useEffect(() => {
    listServices().then(setServices).catch(() => setServices([]));
  }, []);

  if (!services) {
    return (
      <div className="grid gap-3">
        {[0, 1, 2].map((i) => <div key={i} className="glass h-20 animate-pulse rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {services.map((s, i) => (
        <Link
          key={s.id}
          href={`/reservar?servicio=${s.id}`}
          className="glass card-select fade-up flex items-center justify-between rounded-2xl p-4"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div>
            <p className="font-semibold text-white">{s.name}</p>
            <p className="mt-0.5 text-sm text-mist/70">{s.duration_min} min</p>
          </div>
          <span className="text-lg font-semibold text-glow">{formatPrice(s.price)}</span>
        </Link>
      ))}
    </div>
  );
}
