/** "Are you legally eligible to work in Canada? *" -> "are you legally eligible to work in canada" */
export function questionKey(question: string): string {
    const words = question
        .normalize("NFD").replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/\((required|optional|obligatoire|facultatif)\)/g, " ")
        // Match the language before the general word. Other punctuation
        // still separates words (e.g. "5+ years", "ticket #42").
        .match(/c(?:\+\+|#)|[a-z0-9]+/g);
    return words?.join(" ") ?? "";
}
