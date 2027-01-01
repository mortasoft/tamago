/** Mensajes que se pueden dejar en la isla de un amigo. Son cerrados: no hay texto libre que moderar. */
export const VISIT_NOTES = [
  { id: "isla", text: "¡Me encanta tu isla!" },
  { id: "mascota", text: "Tu mascota es una monada." },
  { id: "casa", text: "Qué bien lo tienes todo decorado." },
  { id: "volver", text: "¡Volveremos pronto!" },
  { id: "jugar", text: "Lo hemos pasado genial jugando." },
  { id: "animo", text: "¡Mucho ánimo con la crianza!" },
  { id: "invito", text: "Te toca venir a la nuestra." },
  { id: "gracias", text: "Gracias por invitarnos." },
] as const;

export const noteText = (id: string) => VISIT_NOTES.find((n) => n.id === id)?.text ?? null;
