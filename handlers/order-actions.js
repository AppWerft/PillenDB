import { isValidKvnr } from "../utils/validators/kvnr.js";

export function initOrderActions({
  app,
  medications,
  getSelectedMedicationId,
}) {
  app.querySelector("#action-order").addEventListener("click", () => {
    const medication = medications.find(
      (item) => String(item.id) === String(getSelectedMedicationId()),
    );

    if (!medication) return;

    const actions = app.querySelector("#sheet-actions");
    const orderPanel = app.querySelector("#order-panel");
    const content = app.querySelector(".bottom-sheet-content");

    actions.hidden = true;
    orderPanel.hidden = false;

    console.log("Order-Panel:", {
      hidden: orderPanel.hidden,
      display: getComputedStyle(orderPanel).display,
      height: orderPanel.offsetHeight,
      sheetHeight: content.offsetHeight,
      scrollHeight: content.scrollHeight,
    });

    console.log("Nachbestellung:", medication);
  });
}
