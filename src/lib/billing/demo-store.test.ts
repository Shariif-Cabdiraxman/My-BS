import assert from "node:assert/strict";
import test from "node:test";
import {
  cancelDemoInvoice,
  createDemoSeed,
  createSingleInvoice,
  csvCell,
  generateDemoInvoices,
  getInvoiceStatus,
  getInvoiceTotals,
  makeCsv,
  readDemoState,
  recordDemoPayment,
  signInDemoUser,
  upsertDemoStudent,
} from "./demo-store.ts";

const now = new Date("2026-11-29T12:00:00.000Z");

test("seed provides realistic term data and one consistent student account", () => {
  const state = createDemoSeed(now);
  assert.equal(state.students.length, 120);
  assert.equal(state.invoices.length, 241);
  assert.ok(state.payments.length >= 100);

  const janeInvoices = state.invoices.filter(
    (invoice) => invoice.studentId === "STU-0042",
  );
  const statuses = janeInvoices.map((invoice) => getInvoiceStatus(state, invoice));
  assert.ok(statuses.includes("Paid"));
  assert.ok(statuses.includes("Partially paid"));
  assert.ok(statuses.includes("Overdue"));

  for (const invoice of state.invoices) {
    const totals = getInvoiceTotals(state, invoice);
    assert.ok(totals.paidCents <= totals.totalCents);
  }
});

test("demo sign-in validates credentials and inactive accounts", () => {
  const state = createDemoSeed(now);
  assert.equal(signInDemoUser(state, "admin@demo.school", "demo123").ok, true);
  assert.equal(signInDemoUser(state, "admin@demo.school", "wrong").ok, false);
  const inactive = state.users.find((user) => !user.active);
  assert.ok(inactive);
  const result = signInDemoUser(state, inactive.email, inactive.password);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /deactivated/i);
});

test("counter payment enforces balance and bank reference, then assigns a receipt", () => {
  const state = createDemoSeed(now);
  const invoice = state.invoices.find((item) => item.id === "INV-2026-000123");
  assert.ok(invoice);
  const missingReference = recordDemoPayment(
    state,
    {
      invoiceId: invoice.id,
      amountCents: 1000,
      method: "Bank deposit",
      channel: "COUNTER",
    },
    now,
  );
  assert.equal(missingReference.ok, false);

  const tooMuch = recordDemoPayment(
    state,
    {
      invoiceId: invoice.id,
      amountCents: 999_999,
      method: "Cash",
      channel: "COUNTER",
    },
    now,
  );
  assert.equal(tooMuch.ok, false);

  const saved = recordDemoPayment(
    state,
    {
      invoiceId: invoice.id,
      amountCents: 25_000,
      method: "Bank deposit",
      reference: "DEP-123",
      channel: "COUNTER",
      receivedById: "USR-CASHIER-001",
    },
    now,
  );
  assert.equal(saved.ok, true);
  if (saved.ok) {
    assert.equal(saved.value.payment.id, `RCT-2026-${String(state.receiptCounter).padStart(6, "0")}`);
    assert.equal(
      getInvoiceTotals(saved.value.state, invoice).balanceCents,
      getInvoiceTotals(state, invoice).balanceCents - 25_000,
    );
  }
});

test("invoice generation skips existing students and cancellation protects paid invoices", () => {
  const state = createDemoSeed(now);
  const grade = generateDemoInvoices(state, "Grade 10", "Term 2", "2026-12-15", now);
  assert.equal(grade.ok, true);
  if (grade.ok) {
    assert.equal(grade.value.created, 0);
    assert.ok(grade.value.skipped > 0);
  }

  const paidInvoice = state.invoices.find(
    (invoice) => getInvoiceStatus(state, invoice) === "Paid",
  );
  assert.ok(paidInvoice);
  const result = cancelDemoInvoice(state, paidInvoice.id, "Duplicate entry", now);
  assert.equal(result.ok, false);
});

test("single invoices prevent duplicates and cancellation clears the receivable", () => {
  const state = createDemoSeed(now);
  const feeStructure = state.feeStructures.find(
    (item) => item.grade === "Grade 10" && item.term === "Term 1",
  );
  assert.ok(feeStructure);
  const duplicate = createSingleInvoice(state, {
    studentId: "STU-0042",
    term: "Term 1",
    dueDate: "2026-12-15",
    lines: feeStructure.items,
  }, now);
  assert.equal(duplicate.ok, false);

  const withoutStudentTermInvoice = {
    ...state,
    invoices: state.invoices.filter(
      (invoice) => invoice.studentId !== "STU-0001" || invoice.term !== "Term 1",
    ),
  };
  const created = createSingleInvoice(withoutStudentTermInvoice, {
    studentId: "STU-0001",
    term: "Term 1",
    dueDate: "2026-12-15",
    lines: feeStructure.items,
  }, now);
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const cancelled = cancelDemoInvoice(
    created.value.state,
    created.value.invoice.id,
    "Issued in error",
    now,
  );
  assert.equal(cancelled.ok, true);
  if (cancelled.ok) {
    const invoice = cancelled.value.invoices.find(
      (item) => item.id === created.value.invoice.id,
    );
    assert.ok(invoice);
    assert.equal(getInvoiceTotals(cancelled.value, invoice).balanceCents, 0);
    assert.equal(getInvoiceStatus(cancelled.value, invoice), "Cancelled");
  }
});

test("corrupt local data recovers to seed and unique student checks are enforced", () => {
  const recovered = readDemoState("{bad json", now);
  assert.equal(recovered.recovered, true);
  assert.equal(recovered.state.students.length, 120);

  const state = createDemoSeed(now);
  const duplicate = upsertDemoStudent(state, {
    name: "Another Jane",
    email: "another@example.com",
    studentNumber: "STU-0042",
    grade: "Grade 10",
  });
  assert.equal(duplicate.ok, false);
});

test("CSV cells neutralize spreadsheet formulas and quote embedded delimiters", () => {
  assert.equal(csvCell("=1+1"), "\"'=1+1\"");
  assert.equal(csvCell("O\"Brien, Inc."), "\"O\"\"Brien, Inc.\"");
  assert.equal(
    makeCsv(["name", "amount"], [["=cmd", 125.5]]),
    "\"name\",\"amount\"\r\n\"'=cmd\",\"125.5\"",
  );
});
