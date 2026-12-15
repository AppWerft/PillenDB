// src/handlers/stock-actions.js

// --------------------------------------------------
// Bestandserhöhung
// --------------------------------------------------

export function initStockActions({
    app,
    medications,
    getSelectedMedicationId,
    saveMedication,
    calculateStock,
    todayISO,
    renderMedications
}) {

    // --------------------------------------------------
    // Packung hinzufügen
    // --------------------------------------------------

    app.querySelector("#action-add").addEventListener("click", () => {

        const medication = medications.find(
            item => String(item.id) === String(getSelectedMedicationId())
        );

        if (!medication) return;

        app.querySelector("#sheet-actions").hidden = true;
        app.querySelector("#stock-update-panel").hidden = false;

        app.querySelector("#stock-update-title").textContent =
            "Packung hinzufügen";

        app.querySelector("#initial-stock-fields").hidden = true;
        app.querySelector("#package-count-field").hidden = false;

        app.querySelector("#package-size").value =
            medication.lastPackageSize || "";

        app.querySelector("#package-count").value = 1;

        app.querySelector("#package-size").focus();
    });


    // --------------------------------------------------
    // Bestand übernehmen
    // --------------------------------------------------

    app.querySelector("#save-stock-update").addEventListener("click", async () => {

        const medication = medications.find(
            item => String(item.id) === String(getSelectedMedicationId())
        );

        if (!medication) return;

        const packageSize = Number(
            app.querySelector("#package-size").value
        );

        const packageCount = Number(
            app.querySelector("#package-count").value
        );

        if (
            !Number.isInteger(packageSize) ||
            packageSize <= 0 ||
            !Number.isInteger(packageCount) ||
            packageCount <= 0
        ) {
            alert("Bitte Packungsgröße und Anzahl prüfen.");
            return;
        }

        // Aktuellen Bestand zum heutigen Tag berechnen
        const currentStock = Math.max(0, calculateStock(medication));

        // Medikament aktualisieren
        const updatedMedication = {
            ...medication,

            stock: currentStock + packageSize * packageCount,

            inventoryDate: todayISO(),

            lastPackageSize: packageSize
        };

        try {

            await saveMedication(updatedMedication);

            Object.assign(medication, updatedMedication);

            // Anzeige neu aufbauen
            await renderMedications();
            app.querySelector("#medication-actions").classList.remove("is-open");

        } catch (error) {

            console.error("Bestandserhöhung fehlgeschlagen:", error);

            alert("Der Bestand konnte nicht gespeichert werden.");

        }
    });

}