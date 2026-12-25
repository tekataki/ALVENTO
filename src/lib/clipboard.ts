/**
 * Copia texto al portapapeles, con respaldo para navegadores sin Clipboard API o sin
 * permiso. Con un diálogo modal abierto el resto del documento es inerte: el área temporal
 * va dentro del diálogo.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      const host = document.querySelector<HTMLElement>("dialog[open]") ?? document.body;
      host.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
