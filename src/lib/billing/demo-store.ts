import { z } from "zod";

export const demoRoleSchema = z.enum(["Admin", "Cashier", "Student"]);
export type DemoRole = z.infer<typeof demoRoleSchema>;

const studentSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  studentNumber: z.string(),
  grade: z.string(),
  phone: z.string().optional(),
  active: z.boolean(),
});

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  password: z.string(),
  role: demoRoleSchema,
  active: z.boolean(),
  studentId: z.string().optional(),
  lastSignInAt: z.string().nullable(),
});

const lineSchema = z.object({
  id: z.string(),
  description: z.string().min(1),
  amountCents: z.number().int().positive(),
});

const invoiceSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  term: z.string(),
  issueDate: z.string(),
  dueDate: z.string(),
  lines: z.array(lineSchema).min(1),
  cancelledAt: z.string().optional(),
  cancelReason: z.string().optional(),
});

const paymentSchema = z.object({
  id: z.string(),
  invoiceId: z.string(),
  studentId: z.string(),
  amountCents: z.number().int().positive(),
  method: z.enum(["Card", "Mobile money", "Cash", "Bank deposit", "Card machine"]),
  channel: z.enum(["ONLINE", "COUNTER"]),
  reference: z.string().optional(),
  paidAt: z.string(),
  receivedById: z.string().optional(),
});

const feeStructureSchema = z.object({
  id: z.string(),
  grade: z.string(),
  term: z.string(),
  items: z.array(lineSchema).min(1),
});

const termSchema = z.object({
  name: z.string().min(1),
  startDate: z.string().date(),
  endDate: z.string().date(),
}).refine((term) => term.endDate >= term.startDate, {
  message: "Term end date must be on or after its start date.",
});

const resetTokenSchema = z.object({
  token: z.string(),
  userId: z.string(),
  expiresAt: z.string(),
  usedAt: z.string().optional(),
});

const settingsSchema = z.object({
  schoolName: z.string().min(1),
  currency: z.enum(["USD", "EUR", "GBP", "KES"]),
  invoicePrefix: z.string().regex(/^[A-Z]{2,5}$/),
  receiptPrefix: z.string().regex(/^[A-Z]{2,5}$/),
  terms: z.array(termSchema).min(1),
});

export const demoStateSchema = z.object({
  schemaVersion: z.literal(1),
  students: z.array(studentSchema),
  users: z.array(userSchema),
  invoices: z.array(invoiceSchema),
  payments: z.array(paymentSchema),
  feeStructures: z.array(feeStructureSchema),
  resetTokens: z.array(resetTokenSchema),
  settings: settingsSchema,
  invoiceCounter: z.number().int().nonnegative(),
  receiptCounter: z.number().int().nonnegative(),
});

export type DemoStudent = z.infer<typeof studentSchema>;
export type DemoUser = z.infer<typeof userSchema>;
export type DemoInvoice = z.infer<typeof invoiceSchema>;
export type DemoPayment = z.infer<typeof paymentSchema>;
export type DemoFeeStructure = z.infer<typeof feeStructureSchema>;
export type DemoSettings = z.infer<typeof settingsSchema>;
export type DemoState = z.infer<typeof demoStateSchema>;

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const STORAGE_KEY = "greenfield-billing-demo-v1";

function dayString(date: Date) {
  return date.toISOString().slice(0, 10);
}

function moneyCents(value: number) {
  return Math.round(value * 100);
}

function demoStudent(
  number: string,
  name: string,
  grade: string,
  active = true,
): DemoStudent {
  const studentNumber = `STU-${number.padStart(4, "0")}`;
  const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, ".");
  return {
    id: studentNumber,
    studentNumber,
    name,
    email: `${safeName}@demo.school`,
    grade,
    active,
  };
}

export function createDemoSeed(now = new Date()): DemoState {
  const somaliFirstNames = [
    "Hodan", "Abdirahman", "Halima", "Yusuf", "Fartun", "Khadija", "Guled",
    "Sahra", "Mahad", "Amina", "Mustafe", "Naima", "Hassan", "Ifrah", "Abdi",
    "Muna", "Liban", "Hibo", "Ismail", "Deeqa", "Zakaria", "Sadia", "Faysal", "Nimco",
  ];
  const somaliLastNames = [
    "Warsame", "Farah", "Hassan", "Ali", "Omar", "Ibrahim", "Jama",
    "Abdi", "Nur", "Mohamed", "Duale", "Gelle", "Osman", "Barre", "Hirsi",
    "Shire", "Mire", "Adan", "Samatar", "Egal", "Roble", "Yassin",
  ];
  const fixedStudents = [
    demoStudent("0042", "Hodan Warsame", "Grade 10"),
    demoStudent("0088", "Abdirahman Farah", "Grade 12"),
    demoStudent("0071", "Halima Hassan", "Grade 11"),
    demoStudent("0064", "Yusuf Ali", "Grade 10"),
    demoStudent("0142", "Fartun Omar", "Grade 11"),
  ];
  const fixedIds = new Set(fixedStudents.map((student) => student.id));
  const students = [...fixedStudents];
  for (let number = 1; students.length < 120; number += 1) {
    const studentNumber = `STU-${String(number).padStart(4, "0")}`;
    if (fixedIds.has(studentNumber)) continue;
    const grade = `Grade ${10 + ((number - 1) % 3)}`;
    const active = number < 118;
    const first = somaliFirstNames[(number * 7) % somaliFirstNames.length];
    const last = somaliLastNames[(number * 5 + Math.floor(number / 7)) % somaliLastNames.length];
    students.push(
      demoStudent(
        String(number),
        `${first} ${last}`,
        grade,
        active,
      ),
    );
  }

  const admin: DemoUser = {
    id: "USR-ADMIN-001",
    name: "Guled Jama",
    email: "admin@demo.school",
    password: "demo123",
    role: "Admin",
    active: true,
    lastSignInAt: null,
  };
  const cashier: DemoUser = {
    id: "USR-CASHIER-001",
    name: "Amina Mohamed",
    email: "cashier@demo.school",
    password: "demo123",
    role: "Cashier",
    active: true,
    lastSignInAt: null,
  };
  const secondCashier: DemoUser = {
    id: "USR-CASHIER-002",
    name: "Mahad Nur",
    email: "cashier2@demo.school",
    password: "demo123",
    role: "Cashier",
    active: true,
    lastSignInAt: null,
  };
  const studentUsers: DemoUser[] = students.map((student) => ({
    id: `USR-${student.studentNumber}`,
    name: student.name,
    email:
      student.studentNumber === "STU-0042"
        ? "student@demo.school"
        : student.email,
    password: "demo123",
    role: "Student",
    active: student.active,
    studentId: student.id,
    lastSignInAt: null,
  }));
  const users = [admin, cashier, secondCashier, ...studentUsers];

  const grades = ["Grade 10", "Grade 11", "Grade 12"];
  const terms = [
    { name: "Term 1", startDate: "2026-01-15", endDate: "2026-04-15" },
    { name: "Term 2", startDate: "2026-05-01", endDate: "2026-09-30" },
  ];
  const tuitionByGrade: Record<string, number> = {
    "Grade 10": 1000,
    "Grade 11": 730,
    "Grade 12": 1200,
  };
  const feeStructures: DemoFeeStructure[] = grades.flatMap((grade) =>
    terms.map((term) => ({
      id: `${grade.replace(" ", "-")}-${term.name.replace(" ", "-")}`,
      grade,
      term: term.name,
      items: [
        {
          id: "tuition",
          description: "Tuition",
          amountCents: moneyCents(tuitionByGrade[grade]),
        },
        { id: "lab", description: "Lab fee", amountCents: moneyCents(150) },
        {
          id: "library",
          description: "Library fee",
          amountCents: moneyCents(100),
        },
      ],
    })),
  );
  const reservedNumbers = new Map([
    ["STU-0088", "INV-2026-000088"],
    ["STU-0042", "INV-2026-000123"],
    ["STU-0142", "INV-2026-000142"],
  ]);
  const invoices: DemoInvoice[] = [];
  let invoiceSequence = 1;
  for (const student of students) {
    for (const term of terms) {
      let id = reservedNumbers.get(student.id);
      if (!id || term.name !== "Term 2") {
        while ([88, 123, 142].includes(invoiceSequence)) invoiceSequence += 1;
        id = `INV-2026-${String(invoiceSequence).padStart(6, "0")}`;
        invoiceSequence += 1;
      }
      const structure = feeStructures.find(
        (fee) => fee.grade === student.grade && fee.term === term.name,
      );
      if (!structure) continue;
      invoices.push({
        id,
        studentId: student.id,
        term: term.name,
        issueDate: term.startDate,
        dueDate:
          student.id === "STU-0042" && term.name === "Term 2"
            ? "2026-12-15"
            : term.endDate,
        lines: structure.items.map((item) => ({ ...item })),
      });
    }
  }
  invoices.push({
    id: "INV-2026-000300",
    studentId: "STU-0042",
    term: "Term 2",
    issueDate: "2026-08-15",
    dueDate: "2026-09-30",
    lines: [
      {
        id: "assessment",
        description: "Assessment fee",
        amountCents: moneyCents(180),
      },
    ],
  });
  invoiceSequence = Math.max(invoiceSequence, 301);

  const payments: DemoPayment[] = [];
  let receiptSequence = 1;
  const paymentNow = now.getTime();
  for (let index = 0; index < invoices.length; index += 1) {
    const invoice = invoices[index];
    const student = students.find((item) => item.id === invoice.studentId);
    if (!student) continue;
    const total = invoice.lines.reduce((sum, line) => sum + line.amountCents, 0);
    let amount = 0;
    if (invoice.id === "INV-2026-000123") {
      amount = moneyCents(800);
    } else if (invoice.studentId === "STU-0142" && invoice.term === "Term 2") {
      amount = total;
    } else if (invoice.term === "Term 1") {
      const pattern = index % 20;
      amount = pattern < 17 ? total : pattern < 19 ? Math.floor(total / 2) : 0;
    } else {
      const pattern = index % 10;
      amount = pattern < 4 ? 0 : pattern < 7 ? Math.floor(total / 2) : total;
    }
    if (amount <= 0) continue;
    const cashierId = index % 2 === 0 ? cashier.id : secondCashier.id;
    payments.push({
      id: `RCT-2026-${String(receiptSequence).padStart(6, "0")}`,
      invoiceId: invoice.id,
      studentId: student.id,
      amountCents: amount,
      method:
        index % 4 === 0
          ? "Cash"
          : index % 4 === 1
            ? "Bank deposit"
            : index % 4 === 2
              ? "Card machine"
              : "Card",
      channel: index % 5 === 0 ? "ONLINE" : "COUNTER",
      reference: index % 4 === 1 ? `DEP-${receiptSequence}` : undefined,
      paidAt: new Date(paymentNow - (index % 90) * 86_400_000).toISOString(),
      receivedById: index % 5 === 0 ? undefined : cashierId,
    });
    receiptSequence += 1;
  }

  const settings: DemoSettings = {
    schoolName: "Greenfield Academy",
    currency: "USD",
    invoicePrefix: "INV",
    receiptPrefix: "RCT",
    terms,
  };
  const seed = {
    schemaVersion: 1 as const,
    students,
    users,
    invoices,
    payments,
    feeStructures,
    resetTokens: [],
    settings,
    invoiceCounter: invoiceSequence,
    receiptCounter: receiptSequence,
  };

  return demoStateSchema.parse(seed);
}

export function readDemoState(raw: string | null, now = new Date()) {
  if (!raw) return { state: createDemoSeed(now), recovered: false };
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = demoStateSchema.safeParse(parsed);
    if (result.success) return { state: result.data, recovered: false };
  } catch {
    return { state: createDemoSeed(now), recovered: true };
  }
  return { state: createDemoSeed(now), recovered: true };
}

export function getInvoiceTotals(state: DemoState, invoice: DemoInvoice) {
  const totalCents = invoice.lines.reduce(
    (sum, line) => sum + line.amountCents,
    0,
  );
  const paidCents = state.payments
    .filter((payment) => payment.invoiceId === invoice.id)
    .reduce((sum, payment) => sum + payment.amountCents, 0);
  return {
    totalCents,
    paidCents,
    balanceCents: invoice.cancelledAt ? 0 : Math.max(0, totalCents - paidCents),
  };
}

export function getInvoiceStatus(
  state: DemoState,
  invoice: DemoInvoice,
  today = dayString(new Date()),
) {
  if (invoice.cancelledAt) return "Cancelled";
  const { paidCents, balanceCents } = getInvoiceTotals(state, invoice);
  if (balanceCents === 0) return "Paid";
  if (invoice.dueDate < today) return "Overdue";
  if (paidCents > 0) return "Partially paid";
  return "Unpaid";
}

export function nextInvoiceNumber(state: DemoState, year = new Date().getFullYear()) {
  return `${state.settings.invoicePrefix}-${year}-${String(state.invoiceCounter).padStart(6, "0")}`;
}

export function nextReceiptNumber(state: DemoState, year = new Date().getFullYear()) {
  return `${state.settings.receiptPrefix}-${year}-${String(state.receiptCounter).padStart(6, "0")}`;
}

export const newStudentSchema = z.object({
  name: z.string().trim().min(2, "Enter the student's name"),
  email: z.string().trim().email("Enter a valid email address"),
  studentNumber: z.string().trim().regex(/^STU-\d{4}$/, "Use the format STU-0001"),
  grade: z.enum(["Grade 10", "Grade 11", "Grade 12"]),
  phone: z.string().trim().optional(),
});

export function validateNewStudent(input: unknown): Result<z.infer<typeof newStudentSchema>> {
  const parsed = newStudentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Review the highlighted student details.",
      fieldErrors: parsed.error.issues.reduce<Record<string, string>>((errors, issue) => {
        const key = String(issue.path[0] ?? "form");
        errors[key] ??= issue.message;
        return errors;
      }, {}),
    };
  }
  return { ok: true, value: parsed.data };
}

export function csvCell(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function makeCsv(headers: string[], rows: unknown[][]) {
  return [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
}

export function signInDemoUser(
  state: DemoState,
  email: string,
  password: string,
): Result<DemoUser> {
  const parsed = z
    .object({ email: z.string().trim().email(), password: z.string().min(1) })
    .safeParse({ email, password });
  if (!parsed.success) {
    return { ok: false, error: "Email or password is incorrect" };
  }
  const user = state.users.find(
    (item) => item.email.toLowerCase() === parsed.data.email.toLowerCase(),
  );
  if (!user || user.password !== parsed.data.password) {
    return { ok: false, error: "Email or password is incorrect" };
  }
  if (!user.active) return { ok: false, error: "This account is deactivated" };
  return { ok: true, value: user };
}

const paymentInputSchema = z.object({
  invoiceId: z.string().min(1),
  amountCents: z.number().int().positive(),
  method: z.enum(["Card", "Mobile money", "Cash", "Bank deposit", "Card machine"]),
  channel: z.enum(["ONLINE", "COUNTER"]),
  reference: z.string().trim().optional(),
  receivedById: z.string().optional(),
  paidAt: z.string().datetime().optional(),
  cardNumber: z.string().optional(),
});

export function recordDemoPayment(
  state: DemoState,
  input: unknown,
  now = new Date(),
): Result<{ state: DemoState; payment: DemoPayment }> {
  const parsed = paymentInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter a valid payment amount and method.",
      fieldErrors: parsed.error.issues.reduce<Record<string, string>>((errors, issue) => {
        const key = String(issue.path[0] ?? "form");
        errors[key] ??= issue.message;
        return errors;
      }, {}),
    };
  }
  const values = parsed.data;
  const invoice = state.invoices.find((item) => item.id === values.invoiceId);
  if (!invoice) return { ok: false, error: "Invoice not found." };
  if (invoice.cancelledAt) return { ok: false, error: "Cancelled invoices cannot take payments." };
  const { balanceCents } = getInvoiceTotals(state, invoice);
  if (balanceCents <= 0) return { ok: false, error: "This invoice is already paid." };
  if (values.amountCents > balanceCents) {
    return {
      ok: false,
      error: "Amount cannot exceed the remaining invoice balance.",
      fieldErrors: { amountCents: "Amount exceeds the balance due." },
    };
  }
  if (values.channel === "ONLINE" && values.cardNumber?.replaceAll(" ", "") === "4000000000000002") {
    return { ok: false, error: "Payment declined. No payment was recorded." };
  }
  if (values.method === "Bank deposit" && !values.reference?.trim()) {
    return {
      ok: false,
      error: "A bank deposit reference is required.",
      fieldErrors: { reference: "Enter the bank deposit reference." },
    };
  }
  if (values.channel === "COUNTER") {
    const receiver = state.users.find((user) => user.id === values.receivedById);
    if (!receiver || !receiver.active || !["Admin", "Cashier"].includes(receiver.role)) {
      return { ok: false, error: "Choose an active staff member to record this payment." };
    }
  }
  const student = state.students.find((item) => item.id === invoice.studentId);
  if (!student) return { ok: false, error: "Student record not found." };
  const payment: DemoPayment = {
    id: nextReceiptNumber(state, now.getFullYear()),
    invoiceId: invoice.id,
    studentId: student.id,
    amountCents: values.amountCents,
    method: values.method,
    channel: values.channel,
    reference: values.reference?.trim() || undefined,
    paidAt: values.paidAt || now.toISOString(),
    receivedById: values.channel === "ONLINE" ? undefined : values.receivedById,
  };
  const nextState = demoStateSchema.parse({
    ...state,
    payments: [payment, ...state.payments],
    receiptCounter: state.receiptCounter + 1,
  });
  return { ok: true, value: { state: nextState, payment } };
}

export const invoiceInputSchema = z.object({
  studentId: z.string().min(1),
  term: z.string().min(1),
  dueDate: z.string().date(),
  lines: z.array(lineSchema).min(1),
});

export function createSingleInvoice(
  state: DemoState,
  input: unknown,
  now = new Date(),
): Result<{ state: DemoState; invoice: DemoInvoice }> {
  const parsed = invoiceInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Review the invoice details.",
      fieldErrors: parsed.error.issues.reduce<Record<string, string>>((errors, issue) => {
        const key = String(issue.path[0] ?? "form");
        errors[key] ??= issue.message;
        return errors;
      }, {}),
    };
  }
  const student = state.students.find((item) => item.id === parsed.data.studentId);
  if (!student) return { ok: false, error: "Choose an existing student." };
  if (!student.active) return { ok: false, error: "Invoices cannot be issued to an inactive student." };
  if (!state.settings.terms.some((term) => term.name === parsed.data.term)) {
    return { ok: false, error: "Choose a term configured in billing settings." };
  }
  if (state.invoices.some((invoice) => invoice.studentId === student.id && invoice.term === parsed.data.term)) {
    return { ok: false, error: "This student already has an invoice for the selected term." };
  }
  const invoice: DemoInvoice = {
    ...parsed.data,
    id: nextInvoiceNumber(state, now.getFullYear()),
    issueDate: dayString(now),
  };
  const nextState = demoStateSchema.parse({
    ...state,
    invoices: [invoice, ...state.invoices],
    invoiceCounter: state.invoiceCounter + 1,
  });
  return { ok: true, value: { state: nextState, invoice } };
}

export function previewInvoiceGeneration(
  state: DemoState,
  grade: string,
  term: string,
  dueDate: string,
) {
  const structure = state.feeStructures.find(
    (item) => item.grade === grade && item.term === term,
  );
  if (!structure) {
    return { ok: false as const, error: "Create a fee structure for this class and term first." };
  }
  const students = state.students.filter((student) => student.grade === grade && student.active);
  const alreadyBilled = new Set(
    state.invoices
      .filter((invoice) => invoice.term === term)
      .map((invoice) => invoice.studentId),
  );
  const toCreate = students.filter((student) => !alreadyBilled.has(student.id));
  const skipped = students.filter((student) => alreadyBilled.has(student.id));
  const totalCents =
    structure.items.reduce((sum, item) => sum + item.amountCents, 0) * toCreate.length;
  return { ok: true as const, structure, toCreate, skipped, dueDate, totalCents };
}

export function generateDemoInvoices(
  state: DemoState,
  grade: string,
  term: string,
  dueDate: string,
  now = new Date(),
): Result<{ state: DemoState; created: number; skipped: number }> {
  const preview = previewInvoiceGeneration(state, grade, term, dueDate);
  if (!preview.ok) return preview;
  if (!z.string().date().safeParse(dueDate).success) {
    return { ok: false, error: "Choose a valid due date." };
  }
  let invoiceCounter = state.invoiceCounter;
  const created = preview.toCreate.map((student) => {
    const invoice: DemoInvoice = {
      id: `${state.settings.invoicePrefix}-${now.getFullYear()}-${String(invoiceCounter).padStart(6, "0")}`,
      studentId: student.id,
      term,
      issueDate: dayString(now),
      dueDate,
      lines: preview.structure.items.map((item) => ({ ...item })),
    };
    invoiceCounter += 1;
    return invoice;
  });
  return {
    ok: true,
    value: {
      state: demoStateSchema.parse({
        ...state,
        invoices: [...created, ...state.invoices],
        invoiceCounter,
      }),
      created: created.length,
      skipped: preview.skipped.length,
    },
  };
}

export function cancelDemoInvoice(
  state: DemoState,
  invoiceId: string,
  reason: string,
  now = new Date(),
): Result<DemoState> {
  const parsedReason = z.string().trim().min(5, "Give a reason with at least 5 characters.").safeParse(reason);
  if (!parsedReason.success) {
    return { ok: false, error: parsedReason.error.issues[0]?.message ?? "Enter a reason." };
  }
  const invoice = state.invoices.find((item) => item.id === invoiceId);
  if (!invoice) return { ok: false, error: "Invoice not found." };
  if (invoice.cancelledAt) return { ok: false, error: "This invoice is already cancelled." };
  if (getInvoiceTotals(state, invoice).paidCents > 0) {
    return { ok: false, error: "Invoices with payments cannot be cancelled." };
  }
  return {
    ok: true,
    value: demoStateSchema.parse({
      ...state,
      invoices: state.invoices.map((item) =>
        item.id === invoiceId
          ? { ...item, cancelledAt: now.toISOString(), cancelReason: parsedReason.data }
          : item,
      ),
    }),
  };
}

export function upsertDemoStudent(
  state: DemoState,
  input: unknown,
  existingId?: string,
): Result<{ state: DemoState; student: DemoStudent; resetUrl?: string }> {
  const result = validateNewStudent(input);
  if (!result.ok) return result;
  const { value } = result;
  const conflict = state.students.some(
    (student) =>
      student.id !== existingId &&
      (student.studentNumber.toLowerCase() === value.studentNumber.toLowerCase() ||
        student.email.toLowerCase() === value.email.toLowerCase()),
  );
  const accountConflict = state.users.some(
    (user) =>
      user.studentId !== existingId &&
      user.email.toLowerCase() === value.email.toLowerCase(),
  );
  if (conflict || accountConflict) {
    return {
      ok: false,
      error: "A student with that ID or email already exists.",
      fieldErrors: { studentNumber: "Student ID and email must be unique." },
    };
  }
  if (existingId) {
    const student = state.students.find((item) => item.id === existingId);
    if (!student) return { ok: false, error: "Student not found." };
    const updated = { ...student, ...value };
    return {
      ok: true,
      value: {
        state: demoStateSchema.parse({
          ...state,
          students: state.students.map((item) => (item.id === existingId ? updated : item)),
          users: state.users.map((user) =>
            user.studentId === existingId
              ? { ...user, name: value.name, email: value.email }
              : user,
          ),
        }),
        student: updated,
      },
    };
  }
  const student: DemoStudent = {
    ...value,
    id: value.studentNumber,
    active: true,
  };
  const token = `reset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const user: DemoUser = {
    id: `USR-${student.id}`,
    name: student.name,
    email: student.email,
    password: "demo123",
    role: "Student",
    active: true,
    studentId: student.id,
    lastSignInAt: null,
  };
  return {
    ok: true,
    value: {
      state: demoStateSchema.parse({
        ...state,
        students: [student, ...state.students],
        users: [user, ...state.users],
        resetTokens: [
          ...state.resetTokens,
          {
            token,
            userId: user.id,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          },
        ],
      }),
      student,
      resetUrl: `/?reset=${encodeURIComponent(token)}`,
    },
  };
}

export function setDemoStudentActive(
  state: DemoState,
  studentId: string,
  active: boolean,
): Result<DemoState> {
  const student = state.students.find((item) => item.id === studentId);
  if (!student) return { ok: false, error: "Student not found." };
  return {
    ok: true,
    value: demoStateSchema.parse({
      ...state,
      students: state.students.map((item) =>
        item.id === studentId ? { ...item, active } : item,
      ),
      users: state.users.map((user) =>
        user.studentId === studentId ? { ...user, active } : user,
      ),
    }),
  };
}

const feeStructureInputSchema = z.object({
  grade: z.enum(["Grade 10", "Grade 11", "Grade 12"]),
  term: z.string().min(1),
  items: z.array(
    z.object({
      description: z.string().trim().min(1),
      amountCents: z.number().int().positive(),
    }),
  ).min(1),
});

export function upsertDemoFeeStructure(
  state: DemoState,
  input: unknown,
  existingId?: string,
): Result<DemoState> {
  const parsed = feeStructureInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Add at least one valid fee item." };
  }
  if (!state.settings.terms.some((term) => term.name === parsed.data.term)) {
    return { ok: false, error: "Choose a term configured in billing settings." };
  }
  const duplicate = state.feeStructures.some(
    (item) =>
      item.id !== existingId &&
      item.grade === parsed.data.grade &&
      item.term === parsed.data.term,
  );
  if (duplicate) {
    return { ok: false, error: "A fee structure already exists for this class and term." };
  }
  const updated: DemoFeeStructure = {
    id: existingId ?? `${parsed.data.grade.replace(" ", "-")}-${parsed.data.term.replaceAll(" ", "-")}`,
    grade: parsed.data.grade,
    term: parsed.data.term,
    items: parsed.data.items.map((item, index) => ({
      id: `${existingId ?? "fee"}-${index + 1}`,
      description: item.description,
      amountCents: item.amountCents,
    })),
  };
  return {
    ok: true,
    value: demoStateSchema.parse({
      ...state,
      feeStructures: existingId
        ? state.feeStructures.map((item) => (item.id === existingId ? updated : item))
        : [...state.feeStructures, updated],
    }),
  };
}

const staffInputSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  role: z.enum(["Admin", "Cashier"]),
});

export function createDemoStaff(
  state: DemoState,
  input: unknown,
): Result<{ state: DemoState; user: DemoUser; resetUrl: string }> {
  const parsed = staffInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a name, valid email and staff role." };
  if (state.users.some((user) => user.email.toLowerCase() === parsed.data.email.toLowerCase())) {
    return { ok: false, error: "An account with this email already exists." };
  }
  let userSequence = state.users.length + 1;
  while (state.users.some((existing) => existing.id === `USR-STAFF-${String(userSequence).padStart(3, "0")}`)) {
    userSequence += 1;
  }
  const user: DemoUser = {
    id: `USR-STAFF-${String(userSequence).padStart(3, "0")}`,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    password: "demo123",
    role: parsed.data.role,
    active: true,
    lastSignInAt: null,
  };
  const token = `reset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const next = demoStateSchema.parse({
    ...state,
    users: [user, ...state.users],
    resetTokens: [
      ...state.resetTokens,
      {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
    ],
  });
  return {
    ok: true,
    value: {
      state: next,
      user,
      resetUrl: `/?reset=${encodeURIComponent(token)}`,
    },
  };
}

export function setDemoUserActive(
  state: DemoState,
  targetUserId: string,
  active: boolean,
  actorId: string,
): Result<DemoState> {
  if (!active && targetUserId === actorId) {
    return { ok: false, error: "You cannot deactivate your own account." };
  }
  const target = state.users.find((user) => user.id === targetUserId);
  if (!target || target.role === "Student") return { ok: false, error: "Staff account not found." };
  return {
    ok: true,
    value: demoStateSchema.parse({
      ...state,
      users: state.users.map((user) =>
        user.id === targetUserId ? { ...user, active } : user,
      ),
      students: target.studentId
        ? state.students.map((student) =>
            student.id === target.studentId ? { ...student, active } : student,
          )
        : state.students,
    }),
  };
}

export function createDemoResetLink(
  state: DemoState,
  userId: string,
): Result<{ state: DemoState; resetUrl: string }> {
  if (!state.users.some((user) => user.id === userId)) {
    return { ok: false, error: "Account not found." };
  }
  const token = `reset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return {
    ok: true,
    value: {
      state: demoStateSchema.parse({
        ...state,
        resetTokens: [
          ...state.resetTokens,
          {
            token,
            userId,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          },
        ],
      }),
      resetUrl: `/?reset=${encodeURIComponent(token)}`,
    },
  };
}

export function updateDemoSettings(
  state: DemoState,
  input: unknown,
): Result<DemoState> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the school settings and try again." };
  }
  const terms = [...parsed.data.terms].sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (new Set(terms.map((term) => term.name)).size !== terms.length) {
    return { ok: false, error: "Each billing term must have a unique name." };
  }
  for (let index = 1; index < terms.length; index += 1) {
    if (terms[index].startDate <= terms[index - 1].endDate) {
      return { ok: false, error: "Term date ranges cannot overlap." };
    }
  }
  return {
    ok: true,
    value: demoStateSchema.parse({ ...state, settings: parsed.data }),
  };
}

export function changeDemoPassword(
  state: DemoState,
  userId: string,
  current: string,
  next: string,
  confirm: string,
): Result<DemoState> {
  const user = state.users.find((item) => item.id === userId);
  if (!user || user.password !== current) return { ok: false, error: "Current password is incorrect." };
  if (next.length < 8) return { ok: false, error: "New password must be at least 8 characters." };
  if (next !== confirm) return { ok: false, error: "New passwords do not match." };
  return {
    ok: true,
    value: demoStateSchema.parse({
      ...state,
      users: state.users.map((item) =>
        item.id === userId ? { ...item, password: next } : item,
      ),
    }),
  };
}
