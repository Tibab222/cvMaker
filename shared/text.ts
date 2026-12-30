/** "Montréal" and "Montreal", "Ingénieur" and "ingenieur" are the same word. */
export const foldText = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
