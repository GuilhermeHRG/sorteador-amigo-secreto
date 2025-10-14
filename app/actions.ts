"use server"

import { db } from "@/lib/firebase"
import { collection, addDoc, doc, getDoc, getDocs, updateDoc, query, where } from "firebase/firestore"
import { drawSecretSanta } from "@/lib/secret-santa-logic"
import type { Participant } from "@/lib/types"

export async function createEvent(name: string, revealDate: Date) {
  try {
    const eventRef = await addDoc(collection(db, "events"), {
      name,
      revealDate: revealDate.toISOString(),
      isDrawn: false,
      createdAt: new Date().toISOString(),
    })

    return { success: true, eventId: eventRef.id }
  } catch (error) {
    console.error("Error creating event:", error)
    return { success: false, error: "Erro ao criar evento" }
  }
}

export async function addParticipant(eventId: string, name: string, email?: string) {
  try {
    const participantRef = await addDoc(collection(db, "participants"), {
      eventId,
      name,
      email: email || "",
      assignedTo: null,
      createdAt: new Date().toISOString(),
    })

    return { success: true, participantId: participantRef.id }
  } catch (error) {
    console.error("Error adding participant:", error)
    return { success: false, error: "Erro ao adicionar participante" }
  }
}

export async function performDraw(eventId: string) {
  try {
    // Busca todos os participantes
    const participantsQuery = query(collection(db, "participants"), where("eventId", "==", eventId))
    const participantsSnapshot = await getDocs(participantsQuery)

    const participants: Participant[] = participantsSnapshot.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name,
      email: doc.data().email,
      createdAt: new Date(doc.data().createdAt),
    }))

    if (participants.length < 2) {
      return { success: false, error: "É necessário pelo menos 2 participantes" }
    }

    // Realiza o sorteio
    const assignments = drawSecretSanta(participants)

    // Atualiza os participantes com os sorteios
    const updatePromises = Array.from(assignments.entries()).map(([giverId, receiverId]) =>
      updateDoc(doc(db, "participants", giverId), {
        assignedTo: receiverId,
      }),
    )

    await Promise.all(updatePromises)

    // Marca o evento como sorteado
    await updateDoc(doc(db, "events", eventId), {
      isDrawn: true,
    })

    return { success: true }
  } catch (error) {
    console.error("Error performing draw:", error)
    return { success: false, error: "Erro ao realizar sorteio" }
  }
}

export async function getParticipantAssignment(participantId: string) {
  try {
    const participantDoc = await getDoc(doc(db, "participants", participantId))

    if (!participantDoc.exists()) {
      return { success: false, error: "Participante não encontrado" }
    }

    const participantData = participantDoc.data()
    const assignedToId = participantData.assignedTo

    if (!assignedToId) {
      return { success: false, error: "Sorteio ainda não realizado" }
    }

    const assignedDoc = await getDoc(doc(db, "participants", assignedToId))

    if (!assignedDoc.exists()) {
      return { success: false, error: "Amigo secreto não encontrado" }
    }

    return {
      success: true,
      participant: {
        id: participantDoc.id,
        name: participantData.name,
      },
      assignedTo: {
        id: assignedDoc.id,
        name: assignedDoc.data().name,
      },
    }
  } catch (error) {
    console.error("Error getting assignment:", error)
    return { success: false, error: "Erro ao buscar sorteio" }
  }
}

export async function getEventParticipants(eventId: string) {
  try {
    const eventDoc = await getDoc(doc(db, "events", eventId))

    if (!eventDoc.exists()) {
      return { success: false, error: "Evento não encontrado" }
    }

    const eventData = eventDoc.data()
    const revealDate = new Date(eventData.revealDate)
    const now = new Date()

    // Verifica se já passou da data de revelação
    if (now < revealDate) {
      return {
        success: false,
        error: "A revelação só estará disponível em 31/12",
        revealDate: revealDate.toISOString(),
      }
    }

    const participantsQuery = query(collection(db, "participants"), where("eventId", "==", eventId))
    const participantsSnapshot = await getDocs(participantsQuery)

    const participants = await Promise.all(
      participantsSnapshot.docs.map(async (participantDoc) => {
        const data = participantDoc.data()
        let assignedToName = null

        if (data.assignedTo) {
          const assignedDoc = await getDoc(doc(db, "participants", data.assignedTo))
          if (assignedDoc.exists()) {
            assignedToName = assignedDoc.data().name
          }
        }

        return {
          id: participantDoc.id,
          name: data.name,
          assignedTo: assignedToName,
        }
      }),
    )

    return {
      success: true,
      eventName: eventData.name,
      participants,
    }
  } catch (error) {
    console.error("Error getting event participants:", error)
    return { success: false, error: "Erro ao buscar participantes" }
  }
}

export async function getEventDetails(eventId: string) {
  try {
    const eventDoc = await getDoc(doc(db, "events", eventId))

    if (!eventDoc.exists()) {
      return { success: false, error: "Evento não encontrado" }
    }

    const eventData = eventDoc.data()

    const participantsQuery = query(collection(db, "participants"), where("eventId", "==", eventId))
    const participantsSnapshot = await getDocs(participantsQuery)

    const participants = participantsSnapshot.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name,
      email: doc.data().email,
    }))

    return {
      success: true,
      event: {
        id: eventDoc.id,
        name: eventData.name,
        revealDate: eventData.revealDate,
        isDrawn: eventData.isDrawn,
        participants,
      },
    }
  } catch (error) {
    console.error("Error getting event details:", error)
    return { success: false, error: "Erro ao buscar detalhes do evento" }
  }
}
