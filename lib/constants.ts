export const PROOF_OPTIONS = [
  { value: 'paragon', label: 'Paragon fiskalny' },
  { value: 'faktura', label: 'Faktura VAT / imienna' },
  { value: 'potwierdzenie', label: 'Potwierdzenie przelewu lub płatności' },
  { value: 'email', label: 'E-mail / potwierdzenie zamówienia' },
  { value: 'umowa', label: 'Umowa lub zlecenie' },
  { value: 'inne', label: 'Inny dokument' },
  { value: 'brak', label: 'Nie mam dowodu zakupu' },
] as const;

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  complaint: 'Reklamacja',
  appeal: 'Odwołanie',
  response: 'Odpowiedź',
};

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Roboczy',
  submitted: 'Złożona',
  answered: 'Odpowiedź otrzymana',
  appeal: 'Na etapie odwołania',
  closed: 'Zakończona',
};

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }));

export const TICKET_STATUS_LABELS: Record<string, string> = {
  new: 'Nowe',
  in_progress: 'W toku',
  closed: 'Zamknięte',
};

export const SEVERITY_OPTIONS = [
  { value: 'low', label: 'Drobny problem' },
  { value: 'normal', label: 'Normalny' },
  { value: 'high', label: 'Blokuje korzystanie' },
  { value: 'critical', label: 'Pilne / bezpieczeństwo' },
] as const;

export const UPLOAD_KINDS = [
  { value: 'receipt', label: 'Paragon lub faktura' },
  { value: 'contract', label: 'Umowa lub regulamin' },
  { value: 'warranty', label: 'Karta gwarancyjna' },
  { value: 'damage', label: 'Uszkodzony produkt' },
  { value: 'reply', label: 'Odpowiedź sprzedawcy' },
  { value: 'other', label: 'Inny dokument' },
] as const;

export const UPLOAD_KIND_LABELS: Record<string, string> = Object.fromEntries(UPLOAD_KINDS.map((k) => [k.value, k.label]));

export const TICKET_TYPES = [
  { value: 'contact', label: 'Pytanie ogólne' },
  { value: 'bug', label: 'Zgłoszenie błędu' },
  { value: 'privacy', label: 'Sprawa prywatności / RODO' },
  { value: 'billing', label: 'Płatności' },
] as const;
