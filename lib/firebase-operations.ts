import { db } from "@/lib/firebase"
import {
  collection,
  collectionGroup,
  addDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore"
import { drawSecretSanta } from "@/lib/secret-santa-logic"
import type { Participant } from "@/lib/types"

//  Eventos

export async function createEvent(name: string, revealDate: Date) {
  try {
    console.log(" Criando evento:", name)

    const eventRef = await addDoc(collection(db, "events"), {
      name,
      revealDate: revealDate.toISOString(),
      isDrawn: false,
      createdAt: serverTimestamp(),
    })

    console.log(" Evento criado com sucesso:", eventRef.id)
    return { success: true, eventId: eventRef.id }
  } catch (error) {
    console.error(" Erro ao criar evento:", error)
    return { success: false, error: String(error) }
  }
}

async function deleteInChunks<T>(items: T[], chunkSize: number, fn: (chunk: T[]) => Promise<void>) {
  for (let i = 0; i < items.length; i += chunkSize) {
    await fn(items.slice(i, i + chunkSize));
  }
}

export async function deleteEvent(eventId: string) {
  // 1) participantes na raiz
  const ps = await getDocs(query(collection(db, "participants"), where("eventId", "==", eventId)));

  // 2) draws (subcoleção do evento)
  const drawsSnap = await getDocs(collection(db, `events/${eventId}/draws`));

  // 3) deleta participantes em lotes (limite 500 por batch)
  await deleteInChunks(ps.docs, 450, async (chunk) => {
    const batch = writeBatch(db);
    chunk.forEach(d => batch.delete(d.ref));
    await batch.commit();
  });

  // 4) deleta draws em lotes
  await deleteInChunks(drawsSnap.docs, 450, async (chunk) => {
    const batch = writeBatch(db);
    chunk.forEach(d => batch.delete(d.ref));
    await batch.commit();
  });

  // 5) por fim, deleta o evento
  await deleteDoc(doc(db, "events", eventId));
}


//Participantes (coleção RAIZ)

export async function addParticipant(eventId: string, name: string, email?: string) {
  try {
    console.log(" Adicionando participante:", name, "ao evento:", eventId)

    const participantRef = await addDoc(collection(db, "participants"), {
      eventId,
      name,
      email: email || "",
      assignedTo: null,
      createdAt: serverTimestamp(),
    })

    console.log(" Participante adicionado com sucesso:", participantRef.id)
    return { success: true, participantId: participantRef.id }
  } catch (error) {
    console.error(" Erro ao adicionar participante:", error)
    return { success: false, error: String(error) }
  }
}

// Sorteio

export async function performDraw(eventId: string) {
  try {
    console.log(" Realizando sorteio para evento:", eventId)

    // Busca todos os participantes do evento (na coleção raiz)
    const participantsQuery = query(
      collection(db, "participants"),
      where("eventId", "==", eventId)
    )
    const participantsSnapshot = await getDocs(participantsQuery)
    //@ts-ignore
    const participants: Participant[] = participantsSnapshot.docs.map((d) => ({
      id: d.id,
      name: d.data().name,
      email: d.data().email,
      // createdAt pode ser Timestamp (serverTimestamp), não precisamos converter aqui
    }))

    console.log(" Participantes encontrados:", participants.length)

    if (participants.length < 2) {
      return { success: false, error: "É necessário pelo menos 2 participantes" }
    }

    // Realiza o sorteio
    const assignments = drawSecretSanta(participants)
    console.log(" Sorteio realizado, atualizando participantes...")

    // Atualiza os participantes com os sorteios
    const updatePromises = Array.from(assignments.entries()).map(([giverId, receiverId]) =>
      updateDoc(doc(db, "participants", giverId), { assignedTo: receiverId })
    )
    await Promise.all(updatePromises)

    // Marca o evento como sorteado
    await updateDoc(doc(db, "events", eventId), { isDrawn: true })

    // Cria um registro do sorteio em /events/{eventId}/draws para o admin listar depois
    // Dica: guardar eventId ajuda a fazer filtros com collectionGroup('draws') + where('eventId','==',...)
    await addDoc(collection(db, `events/${eventId}/draws`), {
      eventId,
      pairsCount: participants.length, // ou participants.length / 2 se preferir "pares" literalmente
      createdAt: serverTimestamp(),
      // opcional: salve um resumo do mapping (NÃO recomendado salvar todos os nomes por privacidade)
      // ex.: assignmentsCount: assignments.size
    })

    console.log(" Sorteio concluído com sucesso")
    return { success: true }
  } catch (error) {
    console.error(" Erro ao realizar sorteio:", error)
    return { success: false, error: String(error) }
  }
}

// Consulta do amigo secreto de um participante

export async function getParticipantAssignment(participantId: string) {
  try {
    console.log(" Buscando sorteio do participante:", participantId)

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
      participant: { id: participantDoc.id, name: participantData.name },
      assignedTo: { id: assignedDoc.id, name: assignedDoc.data().name },
    }
  } catch (error) {
    console.error(" Erro ao buscar sorteio:", error)
    return { success: false, error: String(error) }
  }
}

//  Participantes de um evento (para revelação)

export async function getEventParticipants(eventId: string) {
  try {
    console.log(" Buscando participantes do evento:", eventId)

    const eventDoc = await getDoc(doc(db, "events", eventId))
    if (!eventDoc.exists()) {
      return { success: false, error: "Evento não encontrado" }
    }

    const eventData = eventDoc.data()
    const revealDate = new Date(eventData.revealDate)
    const now = new Date()

    // Bloqueia antes da data de revelação
    if (now < revealDate) {
      return {
        success: false,
        error: "A revelação só estará disponível em 31/12",
        revealDate: revealDate.toISOString(),
      }
    }

    const participantsQuery = query(
      collection(db, "participants"),
      where("eventId", "==", eventId)
    )
    const participantsSnapshot = await getDocs(participantsQuery)

    const participants = await Promise.all(
      participantsSnapshot.docs.map(async (pDoc) => {
        const data = pDoc.data()
        let assignedToName: string | null = null

        if (data.assignedTo) {
          const assignedDoc = await getDoc(doc(db, "participants", data.assignedTo))
          if (assignedDoc.exists()) assignedToName = assignedDoc.data().name
        }

        return { id: pDoc.id, name: data.name, assignedTo: assignedToName }
      })
    )

    return {
      success: true,
      eventName: eventData.name,
      participants,
    }
  } catch (error) {
    console.error(" Erro ao buscar participantes:", error)
    return { success: false, error: String(error) }
  }
}

//  Detalhes do evento (dashboard/admin)

export async function getEventDetails(eventId: string) {
  try {
    console.log(" Buscando detalhes do evento:", eventId)

    const eventDoc = await getDoc(doc(db, "events", eventId))
    if (!eventDoc.exists()) {
      return { success: false, error: "Evento não encontrado" }
    }

    const eventData = eventDoc.data()

    const participantsQuery = query(
      collection(db, "participants"),
      where("eventId", "==", eventId)
    )
    const participantsSnapshot = await getDocs(participantsQuery)

    const participants = participantsSnapshot.docs.map((d) => ({
      id: d.id,
      name: d.data().name,
      email: d.data().email,
    }))

    console.log(" Detalhes do evento carregados:", participants.length, "participantes")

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
    console.error(" Erro ao buscar detalhes do evento:", error)
    return { success: false, error: String(error) }
  }
}

//  Admin: Listagem de sorteios

export type DrawDoc = {
  id: string
  eventId?: string
  createdAt?: any // Firebase Timestamp
  pairsCount?: number
  [k: string]: any
}

export async function listAllDraws(): Promise<DrawDoc[]> {
  const snap = await getDocs(collectionGroup(db, "draws"))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as DrawDoc[]
}

export async function listDrawsByEvent(eventId: string): Promise<DrawDoc[]> {
  const cg = collectionGroup(db, "draws")
  const q = query(cg, where("eventId", "==", eventId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as DrawDoc[]
}


//@ts-ignore
export async function listEvents(): Promise<EventDoc[]> {
  // Tenta ordenar por createdAt desc (se você salvou serverTimestamp)
  // Se não tiver índice, o Firestore sugere criar um; dá pra remover o orderBy se preferir.
  //@ts-ignore
  const q = query(collection(db, "events"), orderBy("createdAt", "desc"))
  const snap = await getDocs(q)

  return snap.docs.map((d) => {
    const data = d.data() as any
    return {
      id: d.id,
      name: data?.name ?? "Sem nome",
      revealDate: data?.revealDate,
      isDrawn: data?.isDrawn ?? false,
      createdAt: data?.createdAt, // Timestamp
    }
  })
}