const defaultProducts = [
  { id: "corderito-nube", name: "Corderito Nube", category: "animalitos", label: "Nuevo", emoji: "🐑", image: "corderito.png", price: 380, tone: "pink" },
  { id: "snoopy-flores", name: "Snoopy con Flores", category: "animalitos", label: "", emoji: "🐶", image: "snoopy-crochet.png", price: 420, tone: "green" },
  { id: "link-aventurero", name: "Link Aventurero", category: "fantasia", label: "", emoji: "🗡️", image: "link-crochet.png", price: 350, tone: "yellow" },
  { id: "kirby-estrellita", name: "Kirby Rosa", category: "fantasia", label: "", emoji: "⭐", image: "kirby-crochet.png", price: 490, tone: "lilac" },
  { id: "yoshi-verde", name: "Yoshi Verde", category: "fantasia", label: "", emoji: "🦖", image: "hero-yoshi.png", price: 390, tone: "peach" },
  { id: "muneca-nocturna", name: "Muñequita Nocturna", category: "fantasia", label: "Nuevo", emoji: "🖤", image: "muneca-nocturna.png", price: 460, tone: "lilac" },
  { id: "osito-tortuguita", name: "Osito y Tortuguita", category: "animalitos", label: "Nuevo", emoji: "🐻", image: "osito-tortuguita.png", price: 430, tone: "green" },
  { id: "abejita-mini", name: "Abejita Mini", category: "mini", label: "", emoji: "🐝", image: "abejita.png", imageBackground: "dark", price: 220, tone: "dark" },
];

const productsStorageKey = "peluchitos-products-v1";

function loadProducts() {
  try {
    const savedProducts = localStorage.getItem(productsStorageKey);
    if (!savedProducts) return defaultProducts;

    const parsedProducts = JSON.parse(savedProducts);
    if (!Array.isArray(parsedProducts)) return defaultProducts;

    return parsedProducts.filter((product) => (
      product
      && typeof product.id === "string"
      && typeof product.name === "string"
      && Number.isFinite(Number(product.price))
    ));
  } catch (error) {
    return defaultProducts;
  }
}

const products = loadProducts();

const cartStorageKey = "peluchitos-cart-v1";
const categoryLabels = {
  animalitos: "Animalitos",
  fantasia: "Fantasía",
  mini: "Mini amiguito",
};

const productGrid = document.querySelector("#product-grid");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#product-search");
const filterButtons = document.querySelectorAll(".filter-button");
const cartToggle = document.querySelector("#cart-toggle");
const cartCount = document.querySelector("#cart-count");
const cartTotal = document.querySelector("#cart-total");
const cartPanel = document.querySelector("#cart-panel");
const cartClose = document.querySelector("#cart-close");
const cartEmpty = document.querySelector("#cart-empty");
const cartItems = document.querySelector("#cart-items");
const cartSubtotal = document.querySelector("#cart-subtotal");
const cartClear = document.querySelector("#cart-clear");
const cartStatus = document.querySelector("#cart-status");
const quoteButton = document.querySelector("#quote-button");
const whatsappNumber = "523313436320";
const productDialog = document.querySelector("#product-dialog");
const productDialogClose = document.querySelector("#product-dialog-close");
const productDialogVisual = document.querySelector("#product-dialog-visual");
const productDialogPhoto = document.querySelector("#product-dialog-photo");
const productDialogEmoji = document.querySelector("#product-dialog-emoji");
const productDialogCategory = document.querySelector("#product-dialog-category");
const productDialogTitle = document.querySelector("#product-dialog-title");
const productDialogPrice = document.querySelector("#product-dialog-price");

let activeCategory = "todos";
let isCartOpen = false;
let lastProductTrigger = null;

function formatPrice(amount) {
  const formattedAmount = new Intl.NumberFormat("es-MX", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `$${formattedAmount} MXN`;
}

function openProductDetails(productId, trigger) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  lastProductTrigger = trigger;
  productDialogTitle.textContent = product.name;
  productDialogCategory.textContent = categoryLabels[product.category];
  productDialogPrice.textContent = formatPrice(product.price);

  if (product.image) {
    productDialogPhoto.src = product.image;
    productDialogPhoto.alt = `Peluche de crochet: ${product.name}`;
    productDialogPhoto.classList.toggle("product-dialog-photo-dark", product.imageBackground === "dark");
    productDialogPhoto.hidden = false;
    productDialogEmoji.hidden = true;
    productDialogVisual.classList.toggle("is-dark", product.imageBackground === "dark");
  } else {
    productDialogPhoto.removeAttribute("src");
    productDialogPhoto.hidden = true;
    productDialogEmoji.textContent = product.emoji;
    productDialogEmoji.hidden = false;
    productDialogVisual.classList.remove("is-dark");
  }

  productDialog.showModal();
}

function readCart() {
  try {
    const savedCart = sessionStorage.getItem(cartStorageKey);
    if (!savedCart) return {};

    const parsedCart = JSON.parse(savedCart);
    if (!parsedCart || typeof parsedCart !== "object" || Array.isArray(parsedCart)) {
      throw new Error("El formato del carrito no es válido.");
    }

    return Object.fromEntries(
      Object.entries(parsedCart).filter(([productId, quantity]) => {
        return products.some((product) => product.id === productId)
          && Number.isInteger(quantity)
          && quantity > 0;
      }),
    );
  } catch (error) {
    cartStatus.textContent = "No se pudo recuperar el carrito guardado en esta pestaña.";
    return {};
  }
}

function saveCart() {
  try {
    sessionStorage.setItem(cartStorageKey, JSON.stringify(cart));
    return true;
  } catch (error) {
    return false;
  }
}

function getCartTotals() {
  return products.reduce(
    (totals, product) => {
      const quantity = cart[product.id] || 0;
      totals.quantity += quantity;
      totals.amount += quantity * product.price;
      return totals;
    },
    { quantity: 0, amount: 0 },
  );
}

function renderCart() {
  const totals = getCartTotals();
  const cartProducts = products.filter((product) => cart[product.id] > 0);
  const itemLabel = totals.quantity === 1 ? "artículo" : "artículos";

  cartCount.textContent = String(totals.quantity);
  cartTotal.textContent = formatPrice(totals.amount);
  cartToggle.setAttribute(
    "aria-label",
    `Carrito: ${totals.quantity} ${itemLabel}, total ${formatPrice(totals.amount)}`,
  );
  cartToggle.setAttribute("aria-expanded", String(isCartOpen));
  cartPanel.hidden = !isCartOpen;

  cartEmpty.hidden = cartProducts.length > 0;
  cartItems.innerHTML = cartProducts
    .map((product) => {
      const quantity = cart[product.id];
      return `
        <div class="cart-item">
          <span class="cart-item-emoji" aria-hidden="true">${product.emoji}</span>
          <div class="cart-item-details">
            <strong>${product.name}</strong>
            <span>${formatPrice(product.price)} c/u</span>
          </div>
          <div class="cart-quantity">
            <button type="button" data-cart-action="decrease" data-product-id="${product.id}" aria-label="Quitar una unidad de ${product.name}">−</button>
            <span>${quantity}</span>
            <button type="button" data-cart-action="increase" data-product-id="${product.id}" aria-label="Agregar otra unidad de ${product.name}">+</button>
          </div>
          <strong class="cart-item-total">${formatPrice(quantity * product.price)}</strong>
        </div>
      `;
    })
    .join("");

  cartSubtotal.textContent = formatPrice(totals.amount);
  cartClear.disabled = totals.quantity === 0;

  if (totals.quantity > 0) {
    const quoteLines = cartProducts.map((product) => {
      return `- ${product.name} x ${cart[product.id]}: ${formatPrice(product.price * cart[product.id])}`;
    });
    const message = [
      "Hola, quisiera cotizar estos peluchitos:",
      ...quoteLines,
      `Subtotal estimado: ${formatPrice(totals.amount)}`,
      "¿Me pueden confirmar disponibilidad y opciones de envío?",
    ].join("\n");
    quoteButton.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    quoteButton.classList.remove("is-disabled");
    quoteButton.setAttribute("aria-disabled", "false");
    quoteButton.removeAttribute("tabindex");
  } else {
    quoteButton.removeAttribute("href");
    quoteButton.classList.add("is-disabled");
    quoteButton.setAttribute("aria-disabled", "true");
    quoteButton.setAttribute("tabindex", "-1");
  }
}

function changeCartQuantity(productId, change) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  const quantity = Math.max(0, (cart[productId] || 0) + change);
  if (quantity === 0) {
    delete cart[productId];
  } else {
    cart[productId] = quantity;
  }

  const saved = saveCart();
  renderCart();
  renderProducts();
  cartStatus.textContent = saved
    ? `${product.name}: ${quantity} en el carrito.`
    : "No se pudo guardar en esta pestaña; el carrito se conservará mientras no la cierres.";
}

let cart = readCart();

async function syncProductsFromSupabase() {
  if (!window.supabase || !window.PELUCHITOS_SUPABASE_URL || !window.PELUCHITOS_SUPABASE_PUBLISHABLE_KEY) {
    return;
  }

  try {
    const client = window.supabase.createClient(
      window.PELUCHITOS_SUPABASE_URL,
      window.PELUCHITOS_SUPABASE_PUBLISHABLE_KEY,
    );
    const { data, error } = await client
      .from("peluchitos_products")
      .select("id,name,price,category,label,emoji,tone,image_path")
      .eq("active", true)
      .order("created_at", { ascending: true });

    if (error) throw error;

    const mappedProducts = data.map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      label: product.label || "",
      emoji: product.emoji || "",
      image: product.image_path || "",
      price: Number(product.price),
      tone: product.tone || "pink",
    }));

    products.splice(0, products.length, ...mappedProducts);
    renderProducts();
    renderCart();
  } catch (error) {
    console.warn("No se pudo sincronizar el catálogo con Supabase.", error);
  }
}

function renderProducts() {
  const searchTerm = searchInput.value.trim().toLocaleLowerCase("es");
  const visibleProducts = products.filter((product) => {
    const matchesCategory = activeCategory === "todos" || product.category === activeCategory;
    const matchesSearch = product.name.toLocaleLowerCase("es").includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  productGrid.innerHTML = visibleProducts
    .map(
      (product) => `
        <article class="product-card">
          <div class="product-visual tone-${product.tone}">
            ${product.label ? `<span class="product-badge">${product.label}</span>` : ""}
            <button
              class="product-image-button"
              type="button"
              data-product-detail="${product.id}"
              aria-label="Ver ${product.name} en detalle"
            >
              ${product.image
                ? `<img class="product-photo${product.imageBackground === "dark" ? " product-photo-dark" : ""}" src="${product.image}" alt="" />`
                : `<span class="product-emoji" aria-hidden="true">${product.emoji}</span>`}
            </button>
          </div>
          <div class="product-info">
            <div>
              <h3 class="product-name">${product.name}</h3>
              <span class="product-category">${categoryLabels[product.category]}</span>
            </div>
            <span class="product-price">${formatPrice(product.price)}</span>
          </div>
          <button
            class="add-to-cart"
            type="button"
            data-product-id="${product.id}"
            aria-label="Agregar ${product.name} al carrito"
          >
            ${cart[product.id] ? `Agregar otro · ${cart[product.id]} en carrito` : "Agregar al carrito"}
          </button>
        </article>
      `,
    )
    .join("");

  emptyState.hidden = visibleProducts.length > 0;
}

productGrid.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const detailButton = event.target.closest(".product-image-button");
  if (detailButton) {
    openProductDetails(detailButton.dataset.productDetail, detailButton);
    return;
  }

  const button = event.target.closest(".add-to-cart");
  if (!button) return;
  changeCartQuantity(button.dataset.productId, 1);
});

productDialogClose.addEventListener("click", () => {
  productDialog.close();
});

productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) productDialog.close();
});

productDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") productDialog.close();
});

productDialog.addEventListener("close", () => {
  if (lastProductTrigger && lastProductTrigger.isConnected) lastProductTrigger.focus();
  lastProductTrigger = null;
});

cartToggle.addEventListener("click", () => {
  isCartOpen = !isCartOpen;
  renderCart();
});

cartClose.addEventListener("click", () => {
  isCartOpen = false;
  renderCart();
  cartToggle.focus();
});

cartItems.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;
  const change = button.dataset.cartAction === "increase" ? 1 : -1;
  changeCartQuantity(button.dataset.productId, change);
});

cartClear.addEventListener("click", () => {
  cart = {};
  const saved = saveCart();
  renderCart();
  renderProducts();
  cartStatus.textContent = saved
    ? "Carrito vacío."
    : "No se pudo guardar el cambio; el carrito se conservará mientras no cierres esta pestaña.";
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    renderProducts();
  });
});

searchInput.addEventListener("input", renderProducts);
renderProducts();
renderCart();
syncProductsFromSupabase();
