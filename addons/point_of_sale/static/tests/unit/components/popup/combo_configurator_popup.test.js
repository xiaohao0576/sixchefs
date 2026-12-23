import { test, expect } from "@odoo/hoot";
import { queryAll } from "@odoo/hoot-dom";
import { mountWithCleanup } from "@web/../tests/web_test_helpers";
import { setupPosEnv } from "@point_of_sale/../tests/unit/utils";
import { definePosModels } from "@point_of_sale/../tests/unit/data/generate_model_definitions";
import { ComboConfiguratorPopup } from "@point_of_sale/app/components/popups/combo_configurator_popup/combo_configurator_popup";

definePosModels();

test("combo items are displayed in their configured order", async () => {
    const store = await setupPosEnv();
    const productTemplate = store.models["product.template"].get(7);
    const combo = productTemplate.combo_ids[0];
    const [first, second] = combo.combo_item_ids;
    combo.update({ combo_item_ids: [second.id, first.id] });

    await mountWithCleanup(ComboConfiguratorPopup, {
        props: { productTemplate, getPayload: () => {}, close: () => {} },
    });

    const productIds = Array.from(
        queryAll(".product-list")[0].querySelectorAll(".product-sortable"),
        (product) => Number(product.dataset.productId)
    );
    expect(productIds).toEqual([second.product_id.id, first.product_id.id]);
});

test("formattedComboPrice_contains_no_trailing_zeros", async () => {
    const store = await setupPosEnv();
    const productTemplate = store.models["product.template"].get(7);
    const comboConfigurator = await mountWithCleanup(ComboConfiguratorPopup, {
        props: { productTemplate: productTemplate, getPayload: () => {}, close: () => {} },
    });
    // check if no additional trailing zeros added from formatCurrency when the extra_price has decimals or not
    expect(
        comboConfigurator.formattedComboPrice(productTemplate.combo_ids[0].combo_item_ids[1])
    ).toEqual("+ $ 35");
    expect(
        comboConfigurator.formattedComboPrice(productTemplate.combo_ids[1].combo_item_ids[1])
    ).toEqual("+ $ 50");
});
