"use client";

import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <WifiOff className="h-6 w-6 text-muted-foreground" aria-hidden />
        </div>
        <h1 className="mb-2 text-2xl font-semibold">Sei offline</h1>
        <p className="mb-6 max-w-sm text-sm text-muted-foreground">
          Controlla la connessione a internet e riprova.
        </p>
        <Button onClick={() => window.location.reload()}>Riprova</Button>
      </div>
    </div>
  );
}
