export interface Participant {
  id: string
  name: string
  email?: string
  assignedTo?: string // ID do amigo secreto sorteado
  createdAt: Date
}

export interface SecretSantaEvent {
  id: string
  name: string
  revealDate: Date
  participants: Participant[]
  isDrawn: boolean
  createdAt: Date
}
