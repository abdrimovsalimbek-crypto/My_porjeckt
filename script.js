// Firestore bog'lanishi va mahsulotlarni render qilish
(function () {
  if (!window.FIREBASE_CONFIG || !firebase?.apps) {
    console.warn("Firebase config topilmadi. firebase-config.js ni to'ldiring.");
    return;
  }

  const app = firebase.initializeApp(window.FIREBASE_CONFIG);
  const db = firebase.firestore(app);

  const containers = {
    phones: document.getElementById("phones-list"),
    tvs: document.getElementById("tvs-list"),
    appliances: document.getElementById("appliances-list"),
  };

  const empties = {
    phones: document.getElementById("phones-empty"),
    tvs: document.getElementById("tvs-empty"),
    appliances: document.getElementById("appliances-empty"),
  };

  function renderProducts(category, items) {
    const box = containers[category];
    const emptyEl = empties[category];
    if (!box) return;

    box.innerHTML = "";
    if (!items.length) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    items.forEach((p) => {
      const card = document.createElement("article");
      card.className = "card product";
      const tagHtml = p.tag
        ? `<p class="product-tag${p.tag === "hot" ? " hot" : p.tag === "muted" ? " muted" : ""}">${p.tagLabel || p.tag}</p>`
        : "";
      const specsHtml = Array.isArray(p.specs)
        ? p.specs.map((s) => `<li>${s}</li>`).join("")
        : "";
      card.innerHTML = `
        <h3>${p.title || "Mahsulot"}</h3>
        ${tagHtml}
        <ul class="product-specs">
          ${specsHtml}
        </ul>
        <p class="product-price">${p.price ? p.price.toLocaleString("uz-UZ") + " so'm" : ""}</p>
      `;
      box.appendChild(card);
    });
  }

  async function loadCategory(category) {
    const box = containers[category];
    if (!box) return;
    try {
      const snap = await db
        .collection("products")
        .where("category", "==", category)
        .orderBy("title")
        .get();
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderProducts(category, items);
    } catch (e) {
      console.error("Firestore o'qishda xato:", e);
      if (empties[category]) empties[category].textContent = "Yuklashda xato. Keyinroq urinib ko'ring.";
      if (empties[category]) empties[category].style.display = "block";
    }
  }

  // Admin form (faqat NUR.HTML da bor)
  const adminForm = document.getElementById("admin-form");
  if (adminForm) {
    adminForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = document.getElementById("p-title").value.trim();
      const price = Number(document.getElementById("p-price").value);
      const category = document.getElementById("p-category").value;
      const desc = document.getElementById("p-desc").value.trim();
      const specsText = document.getElementById("p-specs").value.trim();
      const status = document.getElementById("admin-status");
      const specs = specsText ? specsText.split(",").map((s) => s.trim()).filter(Boolean) : [];

      if (!title || !price || !category) {
        status.textContent = "Majburiy maydonlarni to'ldiring.";
        return;
      }

      status.textContent = "Saqlanmoqda...";
      try {
        await db.collection("products").add({
          title,
          price,
          category,
          description: desc,
          specs,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        status.textContent = "Saqlandi!";
        adminForm.reset();
        loadCategory(category);
      } catch (err) {
        console.error(err);
        status.textContent = "Xatolik: saqlanmadi.";
      }
    });
  }

  // Sahifada mavjud bo'lgan bo'limlarni yuklash
  ["phones", "tvs", "appliances"].forEach(loadCategory);
})();

