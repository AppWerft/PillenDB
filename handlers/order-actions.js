
import { isValidKvnr } from "../utils/validators/kvnr.js";
import {
    getOrderData,
    saveOrderData
} from "../database.js";

export function initOrderActions({
    app,
    medications,
    getSelectedMedicationId,
}) {
    const emailInput = app.querySelector("#order-email");
    const kvnrInput = app.querySelector("#order-kvnr");
    const birthdateInput = app.querySelector("#order-birthdate");
    const messageInput = app.querySelector("#order-message");

    // --------------------------------------------------
    // Bestelldaten aus IndexedDB laden
    // --------------------------------------------------

    async function loadOrderData() {
        try {
            const data = await getOrderData();

            emailInput.value = data.email || "";
            kvnrInput.value = data.kvnr || "";
            birthdateInput.value = data.birthdate || "";

        } catch (error) {
            console.error(
                "Bestelldaten konnten nicht geladen werden:",
                error
            );
        }
    }

    // --------------------------------------------------
    // Bestelldaten in IndexedDB speichern
    // --------------------------------------------------

    async function persistOrderData() {
        try {
            await saveOrderData({
                email: emailInput.value.trim(),
                kvnr: kvnrInput.value.trim().toUpperCase(),
                birthdate: birthdateInput.value
            });
        } catch (error) {
            alert("Die Bestelldaten konnten nicht gespeichert werden.");
        }
    }

    // Bei Änderungen speichern
    emailInput.addEventListener("change", persistOrderData);
    kvnrInput.addEventListener("change", persistOrderData);
    birthdateInput.addEventListener("change", persistOrderData);

    // --------------------------------------------------
    // Nachbestellung öffnen
    // --------------------------------------------------

    app.querySelector("#action-order").addEventListener(
        "click",
        async () => {
            const medication = medications.find(
                item =>
                    String(item.id) ===
                    String(getSelectedMedicationId())
            );

            if (!medication) return;

            app.querySelector("#sheet-actions").hidden = true;
            app.querySelector("#order-panel").hidden = false;

            await loadOrderData();

            messageInput.value =
`Guten Tag,

ich bitte um Ausstellung eines Folgerezepts für folgendes Medikament:

${medication.name}

Vielen Dank und freundliche Grüße`;
        }
    );

    // --------------------------------------------------
    // E-Mail vorbereiten
    // --------------------------------------------------

    app.querySelector("#send-order").addEventListener(
        "click",
        async () => {
            const email = emailInput.value.trim();
            const kvnr = kvnrInput.value.trim().toUpperCase();
            const birthdate = birthdateInput.value;

            // E-Mail-Adresse prüfen
            if (!email || !emailInput.checkValidity()) {
                emailInput.reportValidity();
                emailInput.focus();
                return;
            }

            // KVNR nur prüfen, wenn eingetragen
            if (kvnr && !isValidKvnr(kvnr)) {
                alert("Die Krankenversichertennummer ist ungültig.");
                kvnrInput.focus();
                return;
            }

            // Geburtsdatum prüfen
            if (!birthdate) {
                birthdateInput.reportValidity();
                birthdateInput.focus();
                return;
            }

            // Bestelldaten speichern
            await persistOrderData();

            // Nachricht zusammenstellen
            const formattedBirthdate = new Date(
                `${birthdate}T00:00:00`
            ).toLocaleDateString("de-DE");

            let body = messageInput.value.trim();

            body += `\n\nGeburtsdatum: ${formattedBirthdate}`;

            if (kvnr) {
                body += `\nKrankenversichertennummer: ${kvnr}`;
            }

            const subject = "Bitte um Folgerezept";

            // mailto-URL erzeugen
            const mailto =
                `mailto:${encodeURIComponent(email)}` +
                `?subject=${encodeURIComponent(subject)}` +
                `&body=${encodeURIComponent(body)}`;

            window.location.href = mailto;
        }
    );
}
