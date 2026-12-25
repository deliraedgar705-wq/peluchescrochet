const storageKey = "peluchitos-products-v1";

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

const categoryLabels = {
  animalitos: "Animalitos",
  fantasia: "Fantasía",
  mini: "Mini amiguitos",
};

const form = document.querySelector("#product-form");
const idInput = document.querySelector("#product-id");
const nameInput = document.querySelector("#product-name");
const priceInput = document.querySelector("#product-price");
const imageInput = document.querySelector("#product-image");
const categoryInput = document.querySelector("#product-category");
const labelInput = document.querySelector("#product-label");
const emojiInput = document.querySelector("#product-emoji");
const toneInput = document.querySelector("#product-tone");
const productList = document.querySelector("#product-list");
const status = document.querySelector("#admin-status");
const saveButton = document.querySelector("#save-product");
const cancelButton = document.querySelector("#cancel-edit");

function loadProducts() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : structuredClone(defaultProducts);
  } catch (error) {
    return structuredClone(defaultProducts);
  }
}

let products = loadProducts();

function saveProducts(message) {
  localStorage.setItem(storageKey, JSON.stringify(products));
  status.textContent = message;
  render();
}

function formatPrice(price) {
  return `$${Number(price).toLocaleString("es-MX")} MXN`;
}

function render() {
  productList.innerHTML = products.map((product) => `
    <tr>
      <td>${product.name}</td>
      <td>${categoryLabels[product.category] || product.category}</td>
      <td>${formatPrice(product.price)}</td>
      <td>
        <div class="row-actions">
          <button type="button" data-edit="${product.id}">Editar</button>
          <button class="delete" type="button" data-delete="${product.id}">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function resetForm() {
  form.reset();
  idInput.value = "";
  saveButton.textContent = "Guardar producto";
  cancelButton.hidden = true;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const existingId = idInput.value;
  const product = {
    id: existingId || `producto-${Date.now()}`,
    name: nameInput.value.trim(),
    price: Number(priceInput.value),
    image: imageInput.value.trim(),
    category: categoryInput.value,
    label: labelInput.value.trim(),
    emoji: emojiInput.value.trim(),
    tone: toneInput.value,
  };

  if (!product.name || !Number.isFinite(product.price) || product.price < 0) return;

  if (existingId) {
    products = products.map((item) => item.id === existingId ? product : item);
  } else {
    products.push(product);
  }

  resetForm();
  saveProducts(existingId ? "Producto actualizado." : "Producto agregado.");
});

productList.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    const product = products.find((item) => item.id === editButton.dataset.edit);
    if (!product) return;
    idInput.value = product.id;
    nameInput.value = product.name;
    priceInput.value = product.price;
    imageInput.value = product.image || "";
    categoryInput.value = product.category;
    labelInput.value = product.label || "";
    emojiInput.value = product.emoji || "";
    toneInput.value = product.tone || "pink";
    saveButton.textContent = "Actualizar producto";
    cancelButton.hidden = false;
    nameInput.focus();
  }

  if (deleteButton && window.confirm("¿Eliminar este producto del catálogo?")) {
    products = products.filter((item) => item.id !== deleteButton.dataset.delete);
    saveProducts("Producto eliminado.");
  }
});

cancelButton.addEventListener("click", resetForm);

document.querySelector("#reset-products").addEventListener("click", () => {
  if (!window.confirm("¿Restaurar el catálogo original?")) return;
  products = structuredClone(defaultProducts);
  localStorage.removeItem(storageKey);
  resetForm();
  render();
  status.textContent = "Catálogo restaurado.";
});

render();
