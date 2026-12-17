/** Leitura tipada de eventos de formulário nativos (sem FormsModule). */
export function inputValue(event: Event): string {
  return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
}

export function inputNumber(event: Event): number {
  return (event.target as HTMLInputElement).valueAsNumber;
}
