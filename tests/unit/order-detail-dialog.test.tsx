import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { SITE_CONTENT } from "@/config/site-content";

vi.mock("@/context/InventoryContext", () => ({ useInventory: () => ({ updateOrderPacketaInfo: vi.fn() }) }));
vi.mock("@/context/ContentContext", () => ({ useContent: () => ({ content: SITE_CONTENT }) }));
vi.mock("@/lib/supabase", () => ({ supabase: {} }));
vi.mock("@/lib/packeta", () => ({ downloadPacketaLabel: vi.fn() }));
vi.mock("@/components/admin/InvoiceModal", () => ({ default: () => null }));

import { OrderDetailDialog } from "@/components/orders/OrderDetailDialog";

const labels = SITE_CONTENT.admin.orders.detail;
const order = {
    id: "BUP123", status: "paid", total: 308, created_at: "2026-12-20T10:00:00Z", items: [],
    customer: { name: "Jan Novák", email: "jan@example.com" },
    delivery_info: { deliveryMethod: "zasilkovna", packetaPointId: "79" },
};

const renderDetail = (extra: object, isAdmin?: boolean) =>
    render(<Dialog open><OrderDetailDialog order={{ ...order, ...extra }} isAdmin={isAdmin} /></Dialog>);

describe("detail objednávky", () => {
    it.each([
        ["vytvoření zásilky", {}, labels.createPacket],
        ["štítek", { packeta_barcode: "Z1", packeta_packet_id: "1" }, labels.label],
    ])("%s vidí jen admin", (_, extra, label) => {
        const customer = renderDetail(extra);
        expect(screen.queryByRole("button", { name: label })).toBeNull();
        customer.unmount();
        renderDetail(extra, true);
        expect(screen.getByRole("button", { name: label })).toBeTruthy();
    });
});
