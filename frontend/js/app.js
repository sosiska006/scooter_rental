
const API = "/api/scooters";

const list = document.getElementById("scooterList");
const form = document.getElementById("scooterForm");
const message = document.getElementById("message");
const rentalList = document.getElementById("rentalList");
const rentalMessage = document.getElementById("rentalMessage");
const paymentList = document.getElementById("paymentList");

let scooters = [];

async function request(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error(`Ошибка сервера: ${response.status}`);
    }

    if (response.status === 204) return null;

    return response.json();
}

function showMessage(text) {
    message.textContent = text;
}

function updateStats() {
    document.getElementById("totalCount").textContent =
        scooters.length;

    document.getElementById("availableCount").textContent =
        scooters.filter(s => s.status === "AVAILABLE").length;

    document.getElementById("rentedCount").textContent =
        scooters.filter(s => s.status === "RENTED").length;
}

function renderScooters() {
    list.replaceChildren();

    if (scooters.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "Пока нет добавленных самокатов.";
        list.appendChild(empty);
        return;
    }

    scooters.forEach(scooter => {
        const card = document.createElement("article");
        card.className = "scooter-card";

        const top = document.createElement("div");
        top.className = "card-top";

        const title = document.createElement("h3");
        title.textContent = scooter.model;

        const status = document.createElement("span");
        status.className = "status";
        status.textContent =
            scooter.status === "AVAILABLE" ? "Доступен" : "В аренде";

        if (scooter.status === "RENTED") {
            status.classList.add("rented");
        }

        top.append(title, status);

        const battery = document.createElement("div");
        battery.className = "battery";

        const batteryInfo = document.createElement("div");
        batteryInfo.className = "battery-info";

        const batteryLabel = document.createElement("span");
        batteryLabel.textContent = "🔋 Заряд батареи";

        const batteryValue = document.createElement("strong");
        batteryValue.textContent = `${scooter.batteryLevel}%`;

        batteryInfo.append(batteryLabel, batteryValue);

        const track = document.createElement("div");
        track.className = "battery-track";

        const fill = document.createElement("div");
        fill.className = "battery-fill";
        fill.style.width =
            `${Math.max(0, Math.min(100, scooter.batteryLevel))}%`;

        track.appendChild(fill);
        battery.append(batteryInfo, track);

        const price = document.createElement("div");
        price.className = "price";
        price.textContent =
            `${Number(scooter.pricePerMinute).toFixed(2)} ₽ / мин`;

        const actions = document.createElement("div");
        actions.className = "card-actions";

        const edit = document.createElement("button");
        edit.textContent = "Изменить";
        edit.addEventListener("click", () => editScooter(scooter.id));

        const remove = document.createElement("button");
        remove.textContent = "Удалить";
        remove.className = "delete-button";
        remove.addEventListener("click", () => deleteScooter(scooter.id));

        actions.append(edit, remove);
        card.append(top, battery, price, actions);
        list.appendChild(card);
    });
}

async function loadScooters() {
    try {
        showMessage("Загрузка...");
        scooters = await request(API);
        updateStats();
        renderScooters();
        showMessage("");
    } catch (error) {
        showMessage("Не удалось загрузить самокаты. Проверь сервер.");
        console.error(error);
    }
}

form.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("scooterId").value;

    const scooter = {
        model: document.getElementById("model").value.trim(),
        batteryLevel: Number(
            document.getElementById("batteryLevel").value
        ),
        pricePerMinute: Number(
            document.getElementById("pricePerMinute").value
        ),
        status: document.getElementById("status").value
    };

    if (!scooter.model ||
        !Number.isInteger(scooter.batteryLevel) ||
        scooter.batteryLevel < 0 ||
        scooter.batteryLevel > 100 ||
        !Number.isFinite(scooter.pricePerMinute) ||
        scooter.pricePerMinute < 0) {
        showMessage("Проверь правильность введённых данных.");
        return;
    }

    try {
        if (id) {
            await request(`${API}/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(scooter)
            });
            showMessage("Самокат успешно изменён!");
        } else {
            await request(API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(scooter)
            });
            showMessage("Самокат успешно добавлен!");
        }

        resetForm();
        await async function loadRentals() {
    try {
        const rentals = await request("/api/rentals");
        rentalList.replaceChildren();

        if (rentals.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "Пока нет аренд.";
            rentalList.appendChild(empty);
            return;
        }

        rentals.forEach(rental => {
            const card = document.createElement("article");
            card.className = "rental-card";

            const title = document.createElement("h3");
            title.textContent = `Аренда №${rental.id}`;

            const customer = document.createElement("p");
            customer.textContent = `Клиент: ${rental.customerName}`;

            const scooter = document.createElement("p");
            scooter.textContent = `Самокат ID: ${rental.scooterId}`;

            const state = document.createElement("p");
            state.textContent = `Статус: ${rental.status}`;

            card.append(title, customer, scooter, state);

            if (rental.status === "FINISHED") {
                const total = document.createElement("p");
                total.textContent =
                    `Длительность: ${rental.durationMinutes} мин. · Стоимость: ${rental.totalPrice} ₽`;
                card.appendChild(total);
            } else {
                const finish = document.createElement("button");
                finish.className = "rental-finish-button";
                finish.textContent = "Завершить аренду";
                finish.addEventListener("click", () => finishRental(rental.id));
                card.appendChild(finish);
            }

            rentalList.appendChild(card);
        });
    } catch (error) {
        rentalMessage.textContent = "Не удалось загрузить аренды.";
        console.error(error);
    }
}

async function loadPayments() {
    try {
        const payments = await request("/api/payments");
        paymentList.replaceChildren();

        if (payments.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "Платежей пока нет.";
            paymentList.appendChild(empty);
            return;
        }

        payments.forEach(payment => {
            const card = document.createElement("article");
            card.className = "payment-card";

            const title = document.createElement("h3");
            title.textContent = `Платёж №${payment.id}`;

            const rental = document.createElement("p");
            rental.textContent = `Аренда №: ${payment.rentalId}`;

            const amount = document.createElement("p");
            amount.textContent = `Сумма: ${Number(payment.amount).toFixed(2)} ₽`;

            const status = document.createElement("p");
            status.textContent = `Статус: ${payment.status} (демо)`;

            card.append(title, rental, amount, status);
            paymentList.appendChild(card);
        });
    } catch (error) {
        console.error(error);
    }
}

document.getElementById("rentalForm").addEventListener("submit", async event => {
    event.preventDefault();

    const scooterId = Number(document.getElementById("rentalScooterId").value);
    const customerName = document.getElementById("customerName").value.trim();

    if (!Number.isInteger(scooterId) || scooterId < 1 || !customerName) {
        rentalMessage.textContent = "Укажи корректный ID самоката и имя клиента.";
        return;
    }

    try {
        await request("/api/rentals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ scooterId, customerName })
        });

        rentalMessage.textContent = "Аренда успешно начата.";
        event.target.reset();
        await Promise.all([loadScooters(), loadRentals()]);
    } catch (error) {
        rentalMessage.textContent =
            "Не удалось начать аренду. Проверь ID и доступность самоката.";
        console.error(error);
    }
});

async function finishRental(id) {
    try {
        await request(`/api/rentals/${id}/finish`, { method: "POST" });
        rentalMessage.textContent = "Аренда завершена, платёж зарегистрирован.";
        await Promise.all([loadScooters(), loadRentals(), loadPayments()]);
    } catch (error) {
        rentalMessage.textContent = "Не удалось завершить аренду.";
        console.error(error);
    }
}

document.getElementById("refreshPaymentsButton")
    .addEventListener("click", loadPayments);

loadScooters();
loadRentals();
loadPayments();
    } catch (error) {
        showMessage("Не удалось сохранить самокат.");
        console.error(error);
    }
});

function editScooter(id) {
    const scooter = scooters.find(s => s.id === id);
    if (!scooter) return;

    document.getElementById("scooterId").value = scooter.id;
    document.getElementById("model").value = scooter.model;
    document.getElementById("batteryLevel").value =
        scooter.batteryLevel;
    document.getElementById("pricePerMinute").value =
        scooter.pricePerMinute;
    document.getElementById("status").value = scooter.status;

    document.getElementById("formTitle").textContent =
        "Изменить самокат";

    document.getElementById("submitButton").textContent =
        "Сохранить изменения";

    document.getElementById("cancelButton").classList.remove("hidden");

    form.scrollIntoView({ behavior: "smooth" });
}

async function deleteScooter(id) {
    if (!confirm("Точно удалить этот самокат?")) return;

    try {
        await request(`${API}/${id}`, { method: "DELETE" });
        showMessage("Самокат удалён.");
        await loadScooters();
    } catch (error) {
        showMessage("Не удалось удалить самокат.");
        console.error(error);
    }
}

function resetForm() {
    form.reset();
    document.getElementById("scooterId").value = "";
    document.getElementById("formTitle").textContent =
        "Добавить самокат";
    document.getElementById("submitButton").textContent =
        "+ Добавить самокат";
    document.getElementById("cancelButton").classList.add("hidden");
}

document.getElementById("cancelButton")
    .addEventListener("click", resetForm);

document.getElementById("refreshButton")
    .addEventListener("click", loadScooters);

loadScooters();
