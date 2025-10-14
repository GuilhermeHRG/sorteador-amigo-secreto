"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { addParticipant, performDraw, getEventDetails } from "@/lib/firebase-operations"
import { GiftIcon } from "@/components/gift-icon"
import { Snowfall } from "@/components/snowfall"
import Link from "next/link"
import { Copy, Check } from "lucide-react"

interface Participant {
  id: string
  name: string
  email: string
}

interface EventDetails {
  id: string
  name: string
  revealDate: string
  isDrawn: boolean
  participants: Participant[]
}

export default function EventAdminPage({ params }: { params: { eventId: string } }) {
  const { eventId } = params
  const [participantName, setParticipantName] = useState("")
  const [participantEmail, setParticipantEmail] = useState("")
  const [event, setEvent] = useState<EventDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    loadEventDetails()
  }, [eventId])

  const loadEventDetails = async () => {
    console.log("[v0] Carregando detalhes do evento:", eventId)
    const result = await getEventDetails(eventId)
    if (result.success && result.event) {
      setEvent(result.event)
    } else {
      console.error("[v0] Erro ao carregar evento:", result.error)
      setError(result.error || "Erro ao carregar evento")
    }
  }

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    console.log("[v0] Adicionando participante:", participantName)

    try {
      const result = await addParticipant(eventId, participantName, participantEmail)

      if (result.success) {
        setParticipantName("")
        setParticipantEmail("")
        await loadEventDetails()
      } else {
        console.error("[v0] Erro ao adicionar participante:", result.error)
        setError(result.error || "Erro ao adicionar participante")
      }
    } catch (err) {
      console.error("[v0] Exceção ao adicionar participante:", err)
      setError("Erro ao adicionar participante. Verifique as regras do Firestore.")
    }

    setLoading(false)
  }

  const handlePerformDraw = async () => {
    if (!confirm("Tem certeza que deseja realizar o sorteio? Esta ação não pode ser desfeita.")) {
      return
    }

    setLoading(true)
    setError("")

    try {
      const result = await performDraw(eventId)

      if (result.success) {
        alert("Sorteio realizado com sucesso! Agora você pode compartilhar os links.")
        await loadEventDetails()
      } else {
        console.error("[v0] Erro ao realizar sorteio:", result.error)
        setError(result.error || "Erro ao realizar sorteio")
      }
    } catch (err) {
      console.error("[v0] Exceção ao realizar sorteio:", err)
      setError("Erro ao realizar sorteio. Verifique as regras do Firestore.")
    }

    setLoading(false)
  }

  const copyLink = (participantId: string) => {
    const link = `${window.location.origin}/participant/${participantId}`
    navigator.clipboard.writeText(link)
    setCopiedId(participantId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const copyRevealLink = () => {
    const link = `${window.location.origin}/reveal/${eventId}`
    navigator.clipboard.writeText(link)
    setCopiedId("reveal")
    setTimeout(() => setCopiedId(null), 2000)
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        {error ? (
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>Erro</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-destructive">{error}</p>
              <Button asChild className="mt-4">
                <Link href="/admin">Voltar</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <p className="text-muted-foreground">Carregando...</p>
        )}
      </div>
    )
  }

  return (
    <>
      <Snowfall />
      <div className="min-h-screen p-4 py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="border-primary/20 shadow-xl">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <GiftIcon className="w-12 h-12 text-primary" />
              </div>
              <CardTitle className="text-3xl font-bold">{event.name}</CardTitle>
              <CardDescription>Gerencie os participantes e realize o sorteio</CardDescription>
            </CardHeader>
          </Card>

          {error && (
            <Card className="border-destructive/20 bg-destructive/5">
              <CardContent className="pt-6">
                <p className="text-sm text-destructive">{error}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Verifique se as regras do Firestore estão configuradas corretamente.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-secondary/20">
              <CardHeader>
                <CardTitle className="text-xl">Adicionar Participante</CardTitle>
                <CardDescription>Adicione pessoas ao sorteio antes de realizar o sorteio</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddParticipant} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome *</Label>
                    <Input
                      id="name"
                      placeholder="João Silva"
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      required
                      disabled={event.isDrawn}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email (opcional)</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="joao@email.com"
                      value={participantEmail}
                      onChange={(e) => setParticipantEmail(e.target.value)}
                      disabled={event.isDrawn}
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading || event.isDrawn}>
                    {loading ? "Adicionando..." : "Adicionar"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-accent/20">
              <CardHeader>
                <CardTitle className="text-xl">Realizar Sorteio</CardTitle>
                <CardDescription>{event.participants.length} participante(s) cadastrado(s)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!event.isDrawn ? (
                  <>
                    <div className="p-4 rounded-lg bg-muted/50 border border-border">
                      <p className="text-sm text-muted-foreground">
                        ⚠️ Certifique-se de adicionar todos os participantes antes de realizar o sorteio. Esta ação não
                        pode ser desfeita.
                      </p>
                    </div>
                    <Button
                      onClick={handlePerformDraw}
                      className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                      size="lg"
                      disabled={loading || event.participants.length < 2}
                    >
                      🎲 Realizar Sorteio
                    </Button>
                    {event.participants.length < 2 && (
                      <p className="text-sm text-destructive text-center">Adicione pelo menos 2 participantes</p>
                    )}
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-secondary/10 border border-secondary/20">
                      <p className="text-sm font-semibold text-secondary flex items-center gap-2">
                        <Check className="w-4 h-4" />
                        Sorteio realizado com sucesso!
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Link de Revelação (31/12)</Label>
                      <div className="flex gap-2">
                        <Input
                          value={`${typeof window !== "undefined" ? window.location.origin : ""}/reveal/${eventId}`}
                          readOnly
                          className="font-mono text-xs"
                        />
                        <Button type="button" variant="outline" size="icon" onClick={copyRevealLink}>
                          {copiedId === "reveal" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-xl">Participantes</CardTitle>
              <CardDescription>
                {event.isDrawn
                  ? "Compartilhe os links individuais com cada participante"
                  : "Lista de participantes cadastrados"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {event.participants.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhum participante cadastrado ainda</p>
              ) : (
                <div className="space-y-3">
                  {event.participants.map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">{participant.name}</p>
                        {participant.email && <p className="text-sm text-muted-foreground">{participant.email}</p>}
                      </div>
                      {event.isDrawn && (
                        <div className="flex items-center gap-2">
                          <Input
                            value={`${typeof window !== "undefined" ? window.location.origin : ""}/participant/${participant.id}`}
                            readOnly
                            className="w-64 font-mono text-xs"
                          />
                          <Button variant="outline" size="icon" onClick={() => copyLink(participant.id)}>
                            {copiedId === participant.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <Button variant="outline" asChild>
              <Link href="/">Voltar para Home</Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
