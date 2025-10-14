"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
//@ts-ignore
import { createEvent, listEvents, type EventDoc, deleteEvent } from "@/lib/firebase-operations";
import { GiftIcon } from "@/components/gift-icon";
import { Snowfall } from "@/components/snowfall";

function formatISO(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(d);
}

function formatTs(ts?: any) {
  try {
    if (!ts) return "—";
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(d);
  } catch {
    return "—";
  }
}

export default function AdminPage() {
  const router = useRouter();

  // form state
  const [eventName, setEventName] = useState("");
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [errorCreate, setErrorCreate] = useState("");

  // list state
  const [events, setEvents] = useState<EventDoc[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [errorList, setErrorList] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await listEvents();
        setEvents(data);
      } catch (e: any) {
        setErrorList(e?.message ?? "Falha ao carregar eventos");
      } finally {
        setLoadingList(false);
      }
    })();
  }, []);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingCreate(true);
    setErrorCreate("");

    console.log("[admin] Iniciando criação de evento:", eventName);

    try {
      // 31/12 do ano atual às 00:00
      const now = new Date();
      const revealDate = new Date(now.getFullYear(), 11, 31, 0, 0, 0); // mês 11 = dezembro

      const result = await createEvent(eventName, revealDate);

      if (result.success && result.eventId) {
        console.log("[admin] Redirecionando para:", `/admin/${result.eventId}`);
        router.push(`/admin/${result.eventId}`);
      } else {
        console.error("[admin] Erro ao criar evento:", result.error);
        setErrorCreate(result.error || "Erro ao criar evento");
      }
    } catch (err) {
      console.error("[admin] Exceção ao criar evento:", err);
      setErrorCreate("Erro ao criar evento. Verifique as regras do Firestore.");
    } finally {
      setLoadingCreate(false);
    }
  };

  async function handleDelete(evId: string) {
    if (!confirm("Tem certeza que deseja APAGAR este evento e todos os dados relacionados? Esta ação é irreversível.")) return;
    try {
      setDeletingId(evId);
      await deleteEvent(evId);
      setEvents(prev => prev.filter(e => e.id !== evId));
    } catch (e) {
      alert("Falha ao apagar: " + (e as any)?.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <Snowfall />
      <div className="min-h-screen p-4">
        <div className="mx-auto grid w-full max-w-6xl gap-6 md:grid-cols-2">
          {/* Card: Criar evento */}
          <Card className="border-primary/20 shadow-2xl">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <GiftIcon className="w-16 h-16 text-primary" />
              </div>
              <CardTitle className="text-3xl font-bold">Criar Sorteio</CardTitle>
              <CardDescription>Configure seu amigo secreto e adicione os participantes</CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleCreateEvent} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="eventName">Nome do Evento</Label>
                  <Input
                    id="eventName"
                    placeholder="Ex: Amigo Secreto da Família 2025"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    required
                    className="h-12"
                  />
                </div>

                <div className="p-4 rounded-lg bg-secondary/10 border border-secondary/20">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-2xl">📅</span>
                    <div>
                      <p className="font-semibold text-foreground">Data de Revelação</p>
                      <p className="text-muted-foreground">31 de Dezembro às 00:00</p>
                    </div>
                  </div>
                </div>

                {errorCreate && (
                  <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                    <p className="text-sm text-destructive">{errorCreate}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Verifique se as regras do Firestore estão configuradas corretamente.
                    </p>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <Button type="submit" size="lg" className="w-full h-12" disabled={loadingCreate}>
                    {loadingCreate ? "Criando..." : "Criar Evento"}
                  </Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="lg" asChild className="w-full h-12 bg-transparent">
                      <Link href="/">Voltar</Link>
                    </Button>
                    {/* <Button type="button" variant="outline" size="lg" asChild className="w-full h-12 bg-transparent">
                      <Link href="/admin/draws">Ver sorteios</Link>
                    </Button> */}
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Card: Lista de eventos */}
          <Card className="border-primary/20">
            <CardHeader className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-xl font-semibold">Sorteios</CardTitle>
                <CardDescription>Veja e gerencie os sorteios já criados</CardDescription>
              </div>
              {!loadingList && (
                <span className="text-sm text-muted-foreground">{events.length} itens</span>
              )}
            </CardHeader>

            <CardContent>
              {loadingList ? (
                <p>Carregando…</p>
              ) : errorList ? (
                <p className="text-destructive">{errorList}</p>
              ) : events.length === 0 ? (
                <p className="text-muted-foreground">
                  Nenhum evento encontrado. Crie o primeiro ao lado.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-black/5 text-left">
                        <th className="p-3">Nome</th>
                        <th className="p-3">Revelação</th>
                        <th className="p-3">Sorteado?</th>
                        <th className="p-3">Criado em</th>
                        <th className="p-3">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map((ev) => (
                        <tr key={ev.id} className="border-t">
                          <td className="p-3 font-medium">{ev.name}</td>
                          <td className="p-3">{formatISO(ev.revealDate)}</td>
                          <td className="p-3">
                            {ev.isDrawn ? (
                              <span className="rounded bg-green-100 px-2 py-0.5 text-green-700 text-xs">Sim</span>
                            ) : (
                              <span className="rounded bg-yellow-100 px-2 py-0.5 text-yellow-700 text-xs">Não</span>
                            )}
                          </td>
                          <td className="p-3">{formatTs(ev.createdAt)}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-2">
                              <Link
                                href={`/admin/${ev.id}`}
                                className="rounded border px-3 py-1 hover:bg-black/5 hover:cursor-pointer"
                              >
                                Detalhes
                              </Link>
                              <Link
                                href={`/admin/draws?eventId=${ev.id}`}
                                className="rounded border px-3 py-1 hover:bg-black/5 hover:cursor-pointer"
                              >
                                Sorteios
                              </Link>
                              <button
                                onClick={() => handleDelete(ev.id)}
                                disabled={deletingId === ev.id}
                                className="rounded border px-3 py-1 hover:bg-black/5 hover:cursor-pointer text-red-600 disabled:opacity-50"
                              >
                                {deletingId === ev.id ? "Apagando..." : "Apagar"}
                              </button>

                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
