import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    send: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    recentCount: 0,
    withdrawalsMissing: false,
    template: null as null | { subject: string; content_html: string },
    order: null as null | { customer_email: string },
}));

vi.mock("resend", () => ({ Resend: class { emails = { send: mocks.send }; } }));
vi.mock("../../api/_rate-limit", () => ({ checkRateLimit: async () => ({ success: true }) }));
vi.mock("@supabase/supabase-js", () => ({
    createClient: () => ({
        from: (table: string) => {
            const missing = { data: null, count: null, error: { message: "relation does not exist" } };
            const result = async () => ({ data: table === "orders" ? mocks.order : mocks.template, error: null });
            const query: any = {
                select: () => query,
                eq: () => query,
                single: result,
                maybeSingle: result,
                gte: async () => (mocks.withdrawalsMissing ? missing : { count: mocks.recentCount, error: null }),
                insert: (row: unknown) =>
                    table === "withdrawals" && mocks.withdrawalsMissing ? Promise.resolve(missing) : mocks.insert(table, row),
                update: (row: unknown) => ({ eq: (_: string, id: string) => ({ is: async () => mocks.update(table, id, row) }) }),
            };
            return query;
        },
    }),
}));

import handler from "../../api/send-email";

// Přesně to, co posílá formulář na webu
const formBody = {
    type: "withdrawal_request",
    customerName: "Jan Novák",
    orderId: "BUP123",
    customerEmail: "jan@example.com",
    isPartial: false,
    partialNote: "",
    bankAccount: "",
    leaveBlank: "",
};

async function submit(body: Record<string, unknown>) {
    const res = {
        statusCode: 0,
        body: undefined as any,
        status(code: number) { this.statusCode = code; return this; },
        json(value: unknown) { this.body = value; return this; },
        setHeader() { return this; },
    };
    await handler({ method: "POST", headers: {}, body } as any, res as any);
    return res;
}
const customerMail = () => mocks.send.mock.calls.map(([mail]) => mail).find((mail) => mail.to.includes("jan@example.com"));
const adminMail = () => mocks.send.mock.calls.map(([mail]) => mail).find((mail) => mail.to.includes("info@drinkboostup.cz"));

describe("odstoupení od smlouvy přes /api/send-email", () => {
    beforeEach(() => {
        vi.stubEnv("RESEND_API_KEY", "test");
        mocks.send.mockReset().mockResolvedValue({ data: { id: "mail" }, error: null });
        mocks.insert.mockReset().mockResolvedValue({ error: null });
        mocks.update.mockReset().mockResolvedValue({ error: null });
        mocks.recentCount = 0;
        mocks.withdrawalsMissing = false;
        mocks.template = null;
        mocks.order = { customer_email: "jan@example.com" };
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("přijme údaje z formuláře a potvrdí obsah s datem a časem", async () => {
        const res = await submit(formBody);
        expect(res.statusCode).toBe(200);
        expect(res.body).toMatchObject({ success: true, confirmationSent: true });
        const { html } = customerMail();
        expect(html).toContain("Odstoupení od smlouvy přijato");
        expect(html).toContain("Jan Novák");
        expect(html).toContain("BUP123");
        expect(html).toContain("Celá objednávka");
        expect(html).toMatch(/Odesláno:<\/strong> \d+\. \d+\. \d{4} \d{2}:\d{2}:\d{2}/);
        expect(html).not.toContain("{{");
        expect(adminMail().html).toContain("Číslo objednávky i e-mail souhlasí.");
        expect(html).toContain("Neotevřené zboží pošlete");
        expect(html).toContain("Chaloupkova 3002/1a");
    });

    it("přidá obsah odstoupení i do šablony upravené v administraci", async () => {
        mocks.template = { subject: "Vlastní předmět {{orderId}}", content_html: "<p>Vlastní text</p>" };
        await submit(formBody);
        expect(customerMail().subject).toBe("Vlastní předmět BUP123");
        expect(customerMail().html).toContain("Vlastní text");
        expect(customerMail().html).toContain("Obsah odstoupení od smlouvy");
        expect(customerMail().html).toContain("Neotevřené zboží pošlete");
    });

    it("ošetří HTML ve vstupu", async () => {
        await submit({ ...formBody, customerName: "<img src=x onerror=1>", isPartial: true, partialNote: "<script>1</script>" });
        for (const mail of [customerMail(), adminMail()]) {
            expect(mail.html).not.toContain("<img src=x");
            expect(mail.html).not.toContain("<script>1");
        }
    });

    it("nesoulad s objednávkou odstoupení nezastaví", async () => {
        mocks.order = null;
        const res = await submit(formBody);
        expect(res.statusCode).toBe(200);
        expect(adminMail().html).toContain("v systému není");
        expect(JSON.stringify(res.body)).not.toContain("systému");
    });

    it.each([["customerName"], ["orderId"], ["customerEmail"]])("bez %s vrátí 400 a nic neodešle", async (field) => {
        expect((await submit({ ...formBody, [field]: " " })).statusCode).toBe(400);
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it("nepustí víc příjemců v jednom poli", async () => {
        expect((await submit({ ...formBody, customerEmail: "a@example.com,b@example.com" })).statusCode).toBe(400);
    });

    it("přizná, že potvrzení neodešlo, ale odstoupení je zaznamenané", async () => {
        mocks.send.mockResolvedValue({ data: null, error: { message: "down" } });
        const res = await submit(formBody);
        expect(res.statusCode).toBe(200);
        expect(res.body.confirmationSent).toBe(false);
    });

    it("vrátí chybu, když se odstoupení nepodaří nikam zaznamenat", async () => {
        mocks.send.mockResolvedValue({ data: null, error: { message: "down" } });
        mocks.insert.mockResolvedValue({ error: { message: "down" } });
        expect((await submit(formBody)).statusCode).toBe(500);
    });

    const record = () => mocks.insert.mock.calls.find(([table]) => table === "withdrawals")?.[1];

    it("uloží záznam se stejným časem, jaký potvrdí zákazníkovi, a označí objednávku", async () => {
        const before = Date.now();
        const res = await submit({ ...formBody, customerEmail: "Jan@Example.com", isPartial: true, partialNote: "2 lahvičky" });
        expect(record()).toMatchObject({
            order_id: "BUP123",
            order_number: "BUP123",
            customer_name: "Jan Novák",
            customer_email: "jan@example.com",
            is_partial: true,
            partial_note: "2 lahvičky",
            submitted_at: res.body.submittedAt,
        });
        expect(Date.parse(record().submitted_at)).toBeGreaterThanOrEqual(before);
        expect(mocks.update.mock.calls).toEqual([["orders", "BUP123", { withdrawal_requested_at: res.body.submittedAt }]]);
    });

    it.each([[null], [{ customer_email: "nekdo@example.com" }]])("bez shody s objednávkou %j ji neoznačí", async (order) => {
        mocks.order = order;
        expect((await submit(formBody)).statusCode).toBe(200);
        expect(record()).toMatchObject({ order_id: null, order_number: "BUP123" });
        expect(mocks.update).not.toHaveBeenCalled();
    });

    it("funguje i před spuštěním migrace", async () => {
        mocks.withdrawalsMissing = true;
        mocks.update.mockResolvedValue({ error: { message: "column does not exist" } });
        const res = await submit(formBody);
        expect(res.statusCode).toBe(200);
        expect(customerMail()).toBeDefined();
        expect(mocks.insert.mock.calls.map(([table]) => table)).toEqual(["messages"]);
    });

    it("robota zastaví a neohlásí mu úspěch", async () => {
        expect((await submit({ ...formBody, leaveBlank: "x" })).statusCode).toBe(400);
        expect(mocks.send).not.toHaveBeenCalled();
        expect(mocks.insert).not.toHaveBeenCalled();
    });

    it("omezí počet odstoupení z jednoho e-mailu", async () => {
        mocks.recentCount = 5;
        expect((await submit(formBody)).statusCode).toBe(429);
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it.each([[null], [{ subject: "Vlastní", content_html: "<p>Vlastní text {{orderNumber}}</p>" }]])(
        "potvrzení objednávky má právě jeden předvyplněný odkaz bez e-mailu (šablona %j)",
        async (template) => {
            mocks.template = template;
            await submit({
                type: "order_confirmation", to: "jan@example.com", customerName: "Jan", orderNumber: "BUP123",
                total: 100, items: [{ name: "BoostUp", quantity: 1, price: 100 }],
            });
            const { html } = customerMail();
            expect(html.match(/odstoupeni-od-smlouvy\?orderId=BUP123"/g)).toHaveLength(1);
            expect(html).not.toMatch(/odstoupeni-od-smlouvy[^"]*email=/);
        }
    );
});
