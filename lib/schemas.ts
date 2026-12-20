import { z } from 'zod';

const dateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Podaj datę w formacie RRRR-MM-DD.');

export const complaintBaseSchema = z.object({
  categorySlug: z.string().trim().min(1, 'Wybierz rodzaj sprawy.').max(80),
  productName: z.string().trim().max(200).optional().default(''),
  whatHappened: z.string().trim().min(20, 'Opisz sytuację w co najmniej 20 znakach.').max(5000, 'Opis może mieć maksymalnie 5000 znaków.'),
  purchaseDate: dateString,
  purchasePlace: z.string().trim().min(3, 'Podaj miejsce zakupu (np. nazwę sklepu i kanał).').max(300),
  sellerName: z.string().trim().max(200).optional().default(''),
  sellerAddress: z.string().trim().max(300).optional().default(''),
  price: z.string().trim().max(30).optional().default(''),
  proof: z.enum(['paragon', 'faktura', 'potwierdzenie', 'email', 'umowa', 'inne', 'brak']).default('paragon'),
  expectation: z.string().trim().min(3, 'Napisz, czego oczekujesz od sprzedawcy.').max(500),
  priorComplaint: z.enum(['nie', 'tak']).default('nie'),
  priorComplaintDetails: z.string().trim().max(1500).optional().default(''),
  consumerName: z.string().trim().max(150).optional().default(''),
  consumerAddress: z.string().trim().max(250).optional().default(''),
  consumerCity: z.string().trim().max(120).optional().default(''),
  consumerPostalCode: z.string().trim().max(20).optional().default(''),
  consumerEmail: z.union([z.literal(''), z.string().trim().email('Podaj poprawny adres e-mail.')]).optional().default(''),
  consumerPhone: z.string().trim().max(40).optional().default(''),
});

export const complaintGenerateSchema = complaintBaseSchema.extend({
  sellerName: z.string().trim().min(2, 'Podaj nazwę sprzedawcy lub usługodawcy.').max(200),
  sellerAddress: z.string().trim().min(3, 'Podaj adres sprzedawcy lub usługodawcy.').max(300),
  consumerName: z.string().trim().min(3, 'Podaj imię i nazwisko konsumenta.').max(150),
  consumerAddress: z.string().trim().min(3, 'Podaj ulicę i numer domu.').max(250),
  consumerCity: z.string().trim().min(2, 'Podaj miejscowość.').max(120),
});

export const complaintCreateSchema = complaintGenerateSchema.extend({
  uploadIds: z.array(z.string().trim().max(80)).max(8).optional().default([]),
});

export type ComplaintFields = z.infer<typeof complaintBaseSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Podaj imię i nazwisko.').max(120),
  email: z.string().trim().email('Podaj poprawny adres e-mail.').max(200),
  password: z.string().min(10, 'Hasło musi mieć co najmniej 10 znaków.').max(200),
  accept: z.literal(true, { message: 'Musisz zaakceptować regulamin i politykę prywatności.' }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Podaj poprawny adres e-mail.').max(200),
  password: z.string().min(1, 'Podaj hasło.').max(200),
});

export const forgotSchema = z.object({
  email: z.string().trim().email('Podaj poprawny adres e-mail.').max(200),
});

export const resetSchema = z.object({
  token: z.string().min(10, 'Brak tokenu resetowania hasła.'),
  password: z.string().min(10, 'Hasło musi mieć co najmniej 10 znaków.').max(200),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Podaj imię i nazwisko.').max(120),
  address: z.string().trim().max(250).optional().default(''),
  city: z.string().trim().max(120).optional().default(''),
  postalCode: z.string().trim().max(20).optional().default(''),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Podaj dotychczasowe hasło.'),
  newPassword: z.string().min(10, 'Nowe hasło musi mieć co najmniej 10 znaków.').max(200),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Podaj hasło, aby potwierdzić.'),
  confirm: z.literal('USUŃ', { message: 'Wpisz USUŃ, aby potwierdzić usunięcie konta.' }),
});

export const assistantSchema = z.object({
  message: z.string().trim().min(5, 'Napisz wiadomość (co najmniej 5 znaków).').max(2500, 'Wiadomość może mieć maksymalnie 2500 znaków.'),
  categorySlug: z.string().trim().max(80).optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      }),
    )
    .max(8)
    .optional()
    .default([]),
});

export const reviseSchema = z.object({
  instruction: z.string().trim().max(1000).optional().default(''),
});

export const ratingSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Wybierz ocenę od 1 do 5.').max(5),
  comment: z.string().trim().max(600).optional().default(''),
});

export const responseSchema = z
  .object({
    replyText: z.string().trim().max(8000, 'Odpowiedź może mieć maksymalnie 8000 znaków.').optional().default(''),
    replyImage: z
      .string()
      .max(9_000_000, 'Zdjęcie jest zbyt duże. Maksymalny rozmiar to 6 MB.')
      .refine((v) => v === '' || /^data:image\/(jpeg|jpg|png|webp);base64,/.test(v), 'Dozwolone są zdjęcia JPG, PNG i WEBP.')
      .optional()
      .default(''),
  })
  .refine((d) => d.replyText.length >= 20 || d.replyImage.length > 0, {
    message: 'Wklej treść odpowiedzi sprzedawcy (co najmniej 20 znaków) lub dodaj jej zdjęcie.',
    path: ['replyText'],
  });

export const appealSchema = z.object({
  mode: z.enum(['appeal', 'response']).default('appeal'),
  extraContext: z.string().trim().max(1500).optional().default(''),
});

export const caseUpdateSchema = z.object({
  status: z.enum(['draft', 'submitted', 'answered', 'appeal', 'closed']).optional(),
  submittedAt: z.string().trim().max(40).optional(),
  responseDueAt: z.string().trim().max(40).optional(),
  applySuggestedDeadline: z.boolean().optional().default(false),
});

export const noteSchema = z.object({
  content: z.string().trim().min(1, 'Notatka nie może być pusta.').max(2000, 'Notatka może mieć maksymalnie 2000 znaków.'),
});

export const reminderSchema = z.object({
  title: z.string().trim().min(2, 'Podaj tytuł przypomnienia.').max(160),
  note: z.string().trim().max(1000).optional().default(''),
  remindAt: z.string().trim().min(4, 'Podaj datę przypomnienia.').max(40),
  documentId: z.string().trim().max(80).optional().default(''),
});

export const ticketSchema = z.object({
  name: z.string().trim().min(2, 'Podaj imię lub nazwę.').max(120),
  email: z.string().trim().email('Podaj poprawny adres e-mail.').max(200),
  type: z.enum(['contact', 'bug', 'privacy', 'billing']).default('contact'),
  subject: z.string().trim().min(3, 'Podaj temat.').max(160),
  message: z.string().trim().min(10, 'Opisz sprawę w co najmniej 10 znakach.').max(4000),
  pageUrl: z.string().trim().max(500).optional().default(''),
  severity: z.enum(['low', 'normal', 'high', 'critical']).optional(),
});

export const checkoutSchema = z.object({
  planId: z.enum(['assistant', 'standard', 'premium', 'pro']),
});
