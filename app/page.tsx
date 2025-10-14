import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GiftIcon } from "@/components/gift-icon"
import { Snowfall } from "@/components/snowfall"

export default function HomePage() {
  return (
    <>
      <Snowfall />
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl border-primary/20 shadow-2xl">
          <CardHeader className="text-center space-y-4 pb-8">
            <div className="flex justify-center">
              <div className="relative">
                <GiftIcon className="w-24 h-24 text-primary animate-pulse" />
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-accent rounded-full flex items-center justify-center text-2xl">
                  🎅
                </div>
              </div>
            </div>
            <CardTitle className="text-5xl font-bold text-balance bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
              Amigo Secreto
            </CardTitle>
            <CardDescription className="text-lg text-muted-foreground">
              Organize seu amigo secreto de forma simples e divertida! 🎄
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid gap-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border">
                <div className="text-2xl">🎁</div>
                <div>
                  <h3 className="font-semibold text-foreground">Links Únicos</h3>
                  <p className="text-sm text-muted-foreground">
                    Cada participante recebe um link exclusivo para ver seu amigo secreto
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border">
                <div className="text-2xl">🔒</div>
                <div>
                  <h3 className="font-semibold text-foreground">Sorteio Automático</h3>
                  <p className="text-sm text-muted-foreground">
                    Sistema inteligente que garante que ninguém tire a si mesmo
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border">
                <div className="text-2xl">📅</div>
                <div>
                  <h3 className="font-semibold text-foreground">Revelação Programada</h3>
                  <p className="text-sm text-muted-foreground">
                    Configure a data de revelação e todos verão os pares ao mesmo tempo
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button asChild size="lg" className="flex-1 text-lg h-14">
                <Link href="/admin">
                  <GiftIcon className="w-5 h-5 mr-2" />
                  Criar Novo Sorteio
                </Link>
              </Button>
            </div>

            <div className="text-center pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground">Feito com ❤️ para tornar seu Natal mais especial</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
