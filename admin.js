const client = window.supabase.createClient(
  window.PELUCHITOS_SUPABASE_URL,
  window.PELUCHITOS_SUPABASE_PUBLISHABLE_KEY,
);

const loginScreen = document.querySelector("#login-screen");
const adminApp = document.querySelector("#admin-app");
const loginForm = document.querySelector("#login-form");
const loginStatus = document.querySelector("#login-status");

const form = document.querySelector("#product-form");
const idInput = document.querySelector("#product-id");
const imagePathInput = document.querySelector("#product-image-path");
const imageFileInput = document.querySelector("#product-image-file");
const nameInput = document.querySelector("#product-name");
const priceInput = document.querySelector("#product-price");
const categoryInput = document.querySelector("#product-category");
const labelInput = document.querySelector("#product-label");
const emojiInput = document.querySelector("#product-emoji");
const toneInput = document.querySelector("#product-tone");
const productList = document.querySelector("#product-list");
const searchInput = document.querySelector("#product-search");
const status = document.querySelector("#admin-status");
const saveButton = document.querySelector("#save-product");
const cancelButton = document.querySelector("#cancel-edit");
const emptyState = document.querySelector("#empty-state");

const categoryLabels = {
  animalitos: "Animalitos",
  fantasia: "Fantasía",
  mini: "Mini amiguitos",
};

let products = [];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[character]);
}

function formatPrice(price) {
  return `$${Number(price).toLocaleString("es-MX")} MXN`;
}

function showAdmin() {
  loginScreen.hidden = true;
  adminApp.hidden = false;
  loadProducts();
}

function showLogin(message = "") {
  loginScreen.hidden = false;
  adminApp.hidden = true;
  loginStatus.textContent = message;
}

async function ensureAdmin() {
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session) {
    showLogin("No se encontró una sesión activa.");
    return false;
  }

  const { data, error } = await client
    .from("peluchitos_admins")
    .select("user_id")
    .eq("user_id", sessionData.session.user.id)
    .maybeSingle();

  if (error || !data) {
    await client.auth.signOut();
    showLogin(error
      ? `La cuenta inició sesión, pero no pudo verificarse: ${error.message}`
      : "Esta cuenta inició sesión, pero no está registrada en peluchitos_admins.");
    return false;
  }

  showAdmin();
  return true;
}

document.querySelector("#logout-button").addEventListener("click", async () => {
  await client.auth.signOut();
  showLogin();
});

async function loadProducts() {
  const { data, error } = await client
    .from("peluchitos_products")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    status.textContent = `No se pudo cargar el catálogo: ${error.message}`;
    return;
  }

  products = data || [];
  render();
}

function updateStats() {
  document.querySelector("#stat-total").textContent = products.length;
  document.querySelector("#stat-categories").textContent = new Set(products.map((product) => product.category)).size;
  const average = products.length
    ? products.reduce((total, product) => total + Number(product.price), 0) / products.length
    : 0;
  document.querySelector("#stat-average").textContent = formatPrice(Math.round(average));
}

function render() {
  const query = searchInput.value.trim().toLocaleLowerCase("es");
  const visibleProducts = products.filter((product) => (
    product.name.toLocaleLowerCase("es").includes(query)
    || (categoryLabels[product.category] || product.category).toLocaleLowerCase("es").includes(query)
  ));

  document.querySelector("#catalog-count").textContent =
    `${visibleProducts.length} ${visibleProducts.length === 1 ? "producto" : "productos"}`;
  emptyState.hidden = visibleProducts.length > 0;

  productList.innerHTML = visibleProducts.map((product) => `
    <article class="product-row">
      <div class="product-thumb">
        ${product.image_path
          ? `<img src="${escapeHtml(product.image_path)}" alt="" />`
          : `<span>${escapeHtml(product.emoji || "🧶")}</span>`}
      </div>
      <div class="product-info">
        <strong>${escapeHtml(product.name)}</strong>
        <span>${escapeHtml(categoryLabels[product.category] || product.category)}${product.label ? ` · ${escapeHtml(product.label)}` : ""}</span>
      </div>
      <div class="product-price">${formatPrice(product.price)}</div>
      <div class="row-actions">
        <button type="button" data-edit="${escapeHtml(product.id)}">Editar</button>
        <button class="delete" type="button" data-delete="${escapeHtml(product.id)}">Eliminar</button>
      </div>
    </article>
  `).join("");

  updateStats();
}

function resetForm() {
  form.reset();
  idInput.value = "";
  imagePathInput.value = "";
  saveButton.textContent = "Guardar producto";
  document.querySelector("#editor-eyebrow").textContent = "Nuevo producto";
  document.querySelector("#editor-title").textContent = "Agregar peluche";
  cancelButton.hidden = true;
}

async function uploadImage(file) {
  if (!file) return imagePathInput.value || null;

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
  const path = `products/${Date.now()}-${safeName}`;
  const { error } = await client.storage
    .from("peluchitos-images")
    .upload(path, file, { upsert: false });

  if (error) throw error;

  const { data } = client.storage.from("peluchitos-images").getPublicUrl(path);
  return data.publicUrl;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginStatus.textContent = "Iniciando sesión...";
  const email = document.querySelector("#login-email").value.trim();
  const password = document.querySelector("#login-password").value;
  const { error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    loginStatus.textContent = `No se pudo iniciar sesión: ${error.message}`;
    console.error("Supabase sign-in error:", error);
    return;
  }

  loginStatus.textContent = "";
  await ensureAdmin();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveButton.disabled = true;
  status.textContent = "Guardando...";

  try {
    const editing = Boolean(idInput.value);
    const imagePath = await uploadImage(imageFileInput.files[0]);
    const product = {
      name: nameInput.value.trim(),
      price: Number(priceInput.value),
      category: categoryInput.value,
      label: labelInput.value.trim(),
      emoji: emojiInput.value.trim(),
      tone: toneInput.value,
      image_path: imagePath,
      active: true,
      updated_at: new Date().toISOString(),
    };

    if (!product.name || !Number.isFinite(product.price) || product.price < 0) {
      throw new Error("Completa el nombre y un precio válido.");
    }

    const query = idInput.value
      ? client.from("peluchitos_products").update(product).eq("id", idInput.value)
      : client.from("peluchitos_products").insert(product);
    const { error } = await query;
    if (error) throw error;

    resetForm();
    status.textContent = editing ? "Producto actualizado." : "Producto agregado.";
    await loadProducts();
  } catch (error) {
    status.textContent = error.message || "No se pudo guardar el producto.";
  } finally {
    saveButton.disabled = false;
  }
});

productList.addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    const product = products.find((item) => item.id === editButton.dataset.edit);
    if (!product) return;
    idInput.value = product.id;
    imagePathInput.value = product.image_path || "";
    nameInput.value = product.name;
    priceInput.value = product.price;
    categoryInput.value = product.category;
    labelInput.value = product.label || "";
    emojiInput.value = product.emoji || "";
    toneInput.value = product.tone || "pink";
    saveButton.textContent = "Actualizar producto";
    document.querySelector("#editor-eyebrow").textContent = "Edición";
    document.querySelector("#editor-title").textContent = "Modificar peluche";
    cancelButton.hidden = false;
    document.querySelector("#editor").scrollIntoView({ behavior: "smooth", block: "start" });
    nameInput.focus();
  }

  if (deleteButton && window.confirm("¿Eliminar este producto del catálogo?")) {
    const { error } = await client
      .from("peluchitos_products")
      .delete()
      .eq("id", deleteButton.dataset.delete);

    if (error) {
      status.textContent = `No se pudo eliminar: ${error.message}`;
      return;
    }

    status.textContent = "Producto eliminado.";
    await loadProducts();
  }
});

searchInput.addEventListener("input", render);
cancelButton.addEventListener("click", resetForm);

document.querySelector("#new-product").addEventListener("click", () => {
  resetForm();
  document.querySelector("#editor").scrollIntoView({ behavior: "smooth", block: "start" });
  nameInput.focus();
});

document.querySelector("#reset-products").addEventListener("click", () => {
  status.textContent = "La restauración automática local fue deshabilitada. Administra los productos desde Supabase.";
});

ensureAdmin();
