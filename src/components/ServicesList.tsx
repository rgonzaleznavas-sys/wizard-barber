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
    <div className="grid gap-3 md:grid-cols-2">
      {services.map((s, i) => (
        <Link
          key={s.id}
          href={`/reservar?servicio=${s.id}`}
          className="glass card-select fade-up flex items-center gap-4 rounded-2xl p-3"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-royal-deep to-arcane/60">
            {s.image_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={s.image_url} alt={s.name} className="h-full w-full object-cover" loading="lazy" />
              : <div className="grid h-full w-full place-items-center text-2xl">💈</div>}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-white">{s.name}</p>
            <p className="mt-0.5 text-sm text-mist/70">{s.duration_min} min</p>
          </div>
          <span className="text-lg font-semibold text-glow">{formatPrice(s.price)}</span>
        </Link>
      ))}
    </div>
  );
}
