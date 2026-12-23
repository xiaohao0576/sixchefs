import { test, expect, animationFrame } from "@odoo/hoot";
import { mountWithCleanup } from "@web/../tests/web_test_helpers";
import { OrderSummary } from "@point_of_sale/app/screens/product_screen/order_summary/order_summary";
import { setupPosEnv, getFilledOrder } from "../utils";
import { definePosModels } from "../data/generate_model_definitions";
import { queryAll, queryOne } from "@odoo/hoot-dom";

definePosModels();

test("standalone combo items do not show a combo recommendation", async () => {
    const store = await setupPosEnv();
    store.addNewOrder();
    const orderSummary = await mountWithCleanup(OrderSummary);

    for (const productId of [8, 9, 10]) {
        await store.addLineToCurrentOrder({
            product_tmpl_id: store.models["product.product"].get(productId).product_tmpl_id,
            qty: 1,
        });
    }
    await animationFrame();

    expect(orderSummary.state.potentialCombos.length).toBeGreaterThan(0);
    expect(orderSummary.isComboApplicable).toBe(false);
    expect(queryAll(".combo-proposition, .chose-combo-popup")).toHaveLength(0);
    expect(queryAll(".orderline")).toHaveLength(3);
});

test("getNewLine", async () => {
    const store = await setupPosEnv();
    const order = await getFilledOrder(store);
    const orderSummary = await mountWithCleanup(OrderSummary);
    order.getSelectedOrderline().uiState.savedQuantity = 5;
    const newLine = orderSummary.getNewLine();
    expect(newLine.order_id.id).toBe(order.id);
    expect(newLine.qty).toBe(0);
});

test("Display tax include/exclude subtotal label", async () => {
    const store = await setupPosEnv();
    const order = await getFilledOrder(store);

    order.config.iface_tax_included = "total";
    await mountWithCleanup(OrderSummary);
    const total = queryOne(".total");
    const subtotal = queryAll(".subtotal");
    expect(subtotal).toHaveLength(0);
    expect(total.innerHTML).toBe("$&nbsp;17.85");

    order.config.iface_tax_included = "subtotal";
    await animationFrame();
    const total2 = queryOne(".total");
    const subtotal2 = queryOne(".subtotal");
    expect(total2.innerHTML).toBe("$&nbsp;17.85");
    expect(subtotal2.innerHTML).toBe("$&nbsp;15.00");
});
