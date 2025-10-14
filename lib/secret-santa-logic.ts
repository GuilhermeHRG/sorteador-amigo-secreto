import type { Participant } from "./types"

/**
 * Algoritmo de sorteio de amigo secreto
 * Garante que cada pessoa tenha um amigo secreto único
 * e que ninguém tire a si mesmo
 */
export function drawSecretSanta(participants: Participant[]): Map<string, string> {
  if (participants.length < 2) {
    throw new Error("É necessário pelo menos 2 participantes")
  }

  const assignments = new Map<string, string>()
  const available = [...participants]
  const givers = [...participants]

  // Embaralha os participantes
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[available[i], available[j]] = [available[j], available[i]]
  }

  // Tenta fazer o sorteio
  for (let attempt = 0; attempt < 100; attempt++) {
    assignments.clear()
    const tempAvailable = [...available]
    let success = true

    for (const giver of givers) {
      // Filtra para não tirar a si mesmo
      const validReceivers = tempAvailable.filter((p) => p.id !== giver.id)

      if (validReceivers.length === 0) {
        success = false
        break
      }

      // Escolhe aleatoriamente
      const receiverIndex = Math.floor(Math.random() * validReceivers.length)
      const receiver = validReceivers[receiverIndex]

      assignments.set(giver.id, receiver.id)

      // Remove o receiver da lista de disponíveis
      const indexInTemp = tempAvailable.findIndex((p) => p.id === receiver.id)
      tempAvailable.splice(indexInTemp, 1)
    }

    if (success) {
      return assignments
    }

    // Embaralha novamente para próxima tentativa
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[available[i], available[j]] = [available[j], available[i]]
    }
  }

  throw new Error("Não foi possível realizar o sorteio. Tente novamente.")
}
