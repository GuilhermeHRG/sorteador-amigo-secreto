"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getParticipantAssignment } from "@/app/actions"
import { GiftIcon } from "@/components/gift-icon"
import { Snowfall } from "@/components/snowfall"
import { Button } from "@/components/ui/button"

export default function ParticipantPage({
  params,
}: {
  params: Promise<{ participantId: string }>
}) {
  const { participantId } = use(params)
  const [assignment, setAssignment] = useState<{
    participant: { name: string }
    assignedTo: { name: string }
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    loadAssignment()
  }, [participantId])

  const loadAssignment = async () => {
    setLoading(true)
    const result = await getParticipantAssignment(participantId)

    if (result.success && result.participant && result.assignedTo) {
      setAssignment({
        participant: result.participant,
        assignedTo: result.assignedTo,
      })
    } else {
      setError(result.error || "Erro ao carregar sorteio")
    }

    setLoading(false)
  }

  if (loading) {
    return (
      <>
        <Snowfall />
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-primary/20 shadow-2xl">
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">Carregando...</p>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Snowfall />
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-destructive/20 shadow-2xl">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="text-6xl">😕</div>
              </div>
              <CardTitle className="text-2xl">Ops!</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </>
    )
  }

  return (
    <>
      <Snowfall />
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-primary/20 shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <GiftIcon className="w-20 h-20 text-primary animate-pulse" />
            </div>
            <CardTitle className="text-3xl font-bold">Olá, {assignment?.participant.name}! 🎅</CardTitle>
            <CardDescription className="text-base">
              {revealed ? "Seu amigo secreto é..." : "Clique no botão abaixo para revelar seu amigo secreto"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {!revealed ? (
              <Button onClick={() => setRevealed(true)} size="lg" className="w-full h-16 text-xl">
                🎁 Revelar Amigo Secreto
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="p-8 rounded-xl bg-gradient-to-br from-primary/20 via-accent/20 to-secondary/20 border-2 border-primary/30 text-center animate-in fade-in zoom-in duration-500">
                  <p className="text-sm text-muted-foreground mb-2">Seu amigo secreto é:</p>
                  <p className="text-4xl font-bold text-foreground mb-2">{assignment?.assignedTo.name}</p>
                  <p className="text-6xl">🎉</p>
                </div>

                <div className="p-4 rounded-lg bg-muted/50 border border-border">
                  <p className="text-sm text-muted-foreground text-center">
                    💡 Guarde este link! Você pode acessá-lo novamente a qualquer momento para lembrar quem é seu amigo
                    secreto.
                  </p>
                </div>
              </div>
            )}

            <div className="text-center pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">🎄 Feliz Natal e boas festas! 🎄</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
