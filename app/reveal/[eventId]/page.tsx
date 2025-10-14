"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getEventParticipants } from "@/app/actions"
import { GiftIcon } from "@/components/gift-icon"
import { Snowfall } from "@/components/snowfall"

interface ParticipantPair {
  id: string
  name: string
  assignedTo: string | null
}

export default function RevealPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params)
  const [eventName, setEventName] = useState<string>("")
  const [participants, setParticipants] = useState<ParticipantPair[]>([])
  const [error, setError] = useState<string | null>(null)
  const [revealDate, setRevealDate] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadParticipants()
  }, [eventId])

  const loadParticipants = async () => {
    setLoading(true)
    const result = await getEventParticipants(eventId)

    if (result.success && result.participants) {
      setEventName(result.eventName)
      setParticipants(result.participants)
    } else {
      setError(result.error || "Erro ao carregar participantes")
      if (result.revealDate) {
        setRevealDate(result.revealDate)
      }
    }

    setLoading(false)
  }

  if (loading) {
    return (
      <>
        <Snowfall />
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl border-primary/20 shadow-2xl">
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">Carregando...</p>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  if (error) {
    const revealDateObj = revealDate ? new Date(revealDate) : null
    const daysUntilReveal = revealDateObj
      ? Math.ceil((revealDateObj.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
      : 0

    return (
      <>
        <Snowfall />
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-accent/20 shadow-2xl">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="text-6xl">🎁</div>
              </div>
              <CardTitle className="text-3xl font-bold">Aguarde a Revelação!</CardTitle>
              <CardDescription className="text-base">{error}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {revealDateObj && (
                <div className="p-6 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 border-2 border-primary/30 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Faltam apenas</p>
                  <p className="text-5xl font-bold text-foreground mb-2">{daysUntilReveal}</p>
                  <p className="text-lg text-muted-foreground">{daysUntilReveal === 1 ? "dia" : "dias"}</p>
                  <p className="text-sm text-muted-foreground mt-4">📅 {revealDateObj.toLocaleDateString("pt-BR")}</p>
                </div>
              )}
              <div className="text-center pt-4">
                <p className="text-sm text-muted-foreground">🎄 Volte nesta página no dia da revelação! 🎄</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  return (
    <>
      <Snowfall />
      <div className="min-h-screen p-4 py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="border-primary/20 shadow-2xl">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <GiftIcon className="w-16 h-16 text-primary" />
              </div>
              <CardTitle className="text-4xl font-bold">🎉 Revelação! 🎉</CardTitle>
              <CardDescription className="text-lg">{eventName}</CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-2xl">Todos os Pares</CardTitle>
              <CardDescription>Veja quem tirou quem no amigo secreto</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {participants.map((participant) => (
                  <div
                    key={participant.id}
                    className="flex items-center justify-between p-6 rounded-xl bg-gradient-to-r from-card via-card to-primary/5 border border-border hover:border-primary/30 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-3xl">🎅</div>
                      <div>
                        <p className="font-bold text-lg text-foreground">{participant.name}</p>
                        <p className="text-sm text-muted-foreground">tirou</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-bold text-lg text-primary">{participant.assignedTo || "Não sorteado"}</p>
                      </div>
                      <div className="text-3xl">🎁</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="text-center">
            <p className="text-muted-foreground">🎄 Feliz Natal e boas festas para todos! 🎄</p>
          </div>
        </div>
      </div>
    </>
  )
}
