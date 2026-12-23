function toggleMenu() {
    const navLinks = document.getElementById("navLinks");
    if (navLinks) navLinks.classList.toggle("open");
}

function goToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
}

const CART_KEY = "ecoCart";
let memoryCart = [];
let storageAvailable = true;

const PRODUCT_PRICES = {
    "Маленький дом": 1.92,
    "Средний дом": 14,
    "Большой дом": 35
};

function normalizeCartItems(rawList) {
    if (!Array.isArray(rawList)) return [];

    return rawList.map((item, index) => {
        if (typeof item === "string") {
            const name = Object.keys(PRODUCT_PRICES)
                .find(key => item.includes(key)) || item;

            return {
                id: `${Date.now()}-${index}`,
                name,
                price: PRODUCT_PRICES[name] || 0,
                quantity: 1
            };
        }

        if (!item || typeof item !== "object") return null;

        const name = String(item.name || "Проект");

        return {
            id: String(item.id || `${Date.now()}-${index}`),
            name,
            price: Number.isFinite(Number(item.price))
                ? Number(item.price)
                : (PRODUCT_PRICES[name] || 0),
            quantity: Math.max(1, parseInt(item.quantity, 10) || 1)
        };
    }).filter(Boolean);
}

function readCart() {
    try {
        const rawText = window.localStorage.getItem(CART_KEY);
        const saved = JSON.parse(rawText || "[]");
        const normalized = normalizeCartItems(saved);
        memoryCart = normalized;
        return normalized;
    } catch (error) {
        storageAvailable = false;
        console.warn("localStorage недоступен, используется корзина в памяти:", error);
        return normalizeCartItems(memoryCart);
    }
}

let selectedItems = readCart();

function saveCart() {
    memoryCart = selectedItems.map(item => ({ ...item }));

    if (storageAvailable) {
        try {
            window.localStorage.setItem(CART_KEY, JSON.stringify(selectedItems));
        } catch (error) {
            storageAvailable = false;
            console.warn("Не удалось записать в localStorage:", error);
        }
    }

    updateCounterUI();
    renderCart();
}

function getCartCount() {
    return selectedItems.reduce(
        (sum, item) => sum + item.quantity, 0
    );
}

function formatPrice(value) {
    return Number(value).toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function updateCounterUI() {
    const counterEls = document.querySelectorAll("#counter");
    const count = getCartCount();

    counterEls.forEach(el => {
        el.textContent = count;
    });
}

function showToast(text) {
    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = text;
    toast.classList.add("show");

    window.clearTimeout(showToast.timeoutId);

    showToast.timeoutId = window.setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

function getProductPrice(productName, suppliedPrice) {
    if (
        Number.isFinite(Number(suppliedPrice)) &&
        suppliedPrice !== null &&
        suppliedPrice !== ""
    ) {
        return Number(suppliedPrice);
    }

    const product = Object.keys(PRODUCT_PRICES)
        .find(name => productName.includes(name));

    return product ? PRODUCT_PRICES[product] : 0;
}

function orderProduct(productName, suppliedPrice) {
    const rawName = String(productName || "Проект");
    const name = Object.keys(PRODUCT_PRICES)
        .find(key => rawName.includes(key)) || rawName;

    const price = getProductPrice(rawName, suppliedPrice);

    const existing = selectedItems.find(
        item => item.name === name
    );

    if (existing) {
        existing.quantity += 1;
    } else {
        selectedItems.push({
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            name,
            price,
            quantity: 1
        });
    }

    saveCart();

    const msgEl = document.getElementById("message");

    if (msgEl) {
        msgEl.textContent = "Добавлено в заявку: " + name;
    }

    showToast("Добавлено в корзину: " + name);
}

function changeCartQuantity(index, change) {
    const item = selectedItems[index];

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        selectedItems.splice(index, 1);
    }

    saveCart();
}

function removeCartItem(index) {
    if (index < 0 || index >= selectedItems.length) return;

    selectedItems.splice(index, 1);

    saveCart();

    showToast("Проект удалён из корзины");
}

function clearCart() {
    selectedItems = [];

    saveCart();

    showToast("Корзина очищена");
}

function renderCart() {
    const list = document.getElementById("cartItems");
    const totalEl = document.getElementById("cartTotal");
    const emptyEl = document.getElementById("cartEmpty");

    if (list) {
        list.replaceChildren();

        const isEmpty = selectedItems.length === 0;

        if (emptyEl) {
            emptyEl.hidden = !isEmpty;
        }

        selectedItems.forEach((item, index) => {
            const row = document.createElement("div");
            row.className = "cart-item";

            const details = document.createElement("div");
            details.className = "cart-item-details";

            const title = document.createElement("strong");
            title.textContent = item.name;

            const price = document.createElement("span");
            price.textContent =
                `${formatPrice(item.price)} млн ₸ за шт.`;

            details.append(title, price);

            const controls = document.createElement("div");
            controls.className = "cart-item-controls";

            const minus = document.createElement("button");
            minus.type = "button";
            minus.className = "cart-small-btn";
            minus.textContent = "−";
            minus.setAttribute(
                "aria-label",
                `Уменьшить количество: ${item.name}`
            );

            minus.addEventListener("click", () => {
                changeCartQuantity(index, -1);
            });

            const quantity = document.createElement("span");
            quantity.textContent = item.quantity;

            const plus = document.createElement("button");
            plus.type = "button";
            plus.className = "cart-small-btn";
            plus.textContent = "+";
            plus.setAttribute(
                "aria-label",
                `Увеличить количество: ${item.name}`
            );

            plus.addEventListener("click", () => {
                changeCartQuantity(index, 1);
            });

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "cart-remove-btn";
            remove.textContent = "Удалить";

            remove.addEventListener("click", () => {
                removeCartItem(index);
            });

            controls.append(minus, quantity, plus, remove);

            row.append(details, controls);

            list.append(row);
        });

        const total = selectedItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );

        if (totalEl) {
            totalEl.textContent = `${formatPrice(total)} млн ₸`;
        }
    }

    const messageArea = document.getElementById("messageInput");

    if (messageArea && selectedItems.length) {
        messageArea.value =
            "Здравствуйте! Интересуют проекты: " +
            selectedItems
                .map(item => `${item.name} — ${item.quantity} шт.`)
                .join(", ") + ".";
    } else if (messageArea && !selectedItems.length) {
        messageArea.value = "";
    }
}

// КАЛЬКУЛЯТОР СТОИМОСТИ

function calculateTotal() {
    const houseSelect = document.getElementById("houseSelect");
    const solarOpt = document.getElementById("solarOpt");
    const interiorOpt = document.getElementById("interiorOpt");
    const totalPriceEl = document.getElementById("totalPrice");

    if (!houseSelect || !totalPriceEl) return;

    let total = Number(houseSelect.value) || 0;

    if (solarOpt && solarOpt.checked) {
        total += 1.2;
    }

    if (interiorOpt && interiorOpt.checked) {
        total += 1.5;
    }

    totalPriceEl.textContent = formatPrice(total);
}

// ОТПРАВКА ЗАЯВКИ

async function submitOrderForm(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');

    if (submitBtn) submitBtn.disabled = true;

    try {
        form.submit();
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    selectedItems = readCart();
    updateCounterUI();
    renderCart();
    calculateTotal();
});