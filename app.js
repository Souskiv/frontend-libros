const API_BASE_URL = "https://libros-api-0vno.onrender.com/api/v1/demo";

const recordForm = document.getElementById("record-form");
const nameInput = document.getElementById("name-input");
const titleInput = document.getElementById("title-input");
const descriptionInput = document.getElementById("description-input");
const activeList = document.getElementById("active-list");
const inactiveList = document.getElementById("inactive-list");
const countActive = document.getElementById("count-active");
const countInactive = document.getElementById("count-inactive");
const emptyMessage = document.getElementById("empty-message");
const statusEl = document.getElementById("status");

const editModal = document.getElementById("edit-modal");
const editForm = document.getElementById("edit-form");
const editIdInput = document.getElementById("edit-id");
const editNameInput = document.getElementById("edit-name");
const editTitleInput = document.getElementById("edit-title");
const editDescriptionInput = document.getElementById("edit-description");
const editActiveInput = document.getElementById("edit-active");

function showStatus(message, type = "info") {
  statusEl.textContent = message;
  statusEl.className = `status status--${type}`;
  statusEl.hidden = false;
}

function hideStatus() {
  statusEl.hidden = true;
}

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Error ${response.status}`;
    try {
      const body = await response.json();
      message = body.message || message;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    throw new Error(message);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function createRecordElement(record) {
  const item = document.createElement("li");
  item.className = `record-item${record.active ? "" : " record-item--inactive"}`;
  item.dataset.id = record._id;

  const activeLabel = document.createElement("label");
  activeLabel.className = "record-item__status";
  activeLabel.title = record.active ? "Marcar como inactivo" : "Marcar como activo";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "record-item__checkbox";
  checkbox.checked = record.active;
  checkbox.setAttribute(
    "aria-label",
    record.active ? "Marcar registro como inactivo" : "Marcar registro como activo",
  );
  activeLabel.append(checkbox);

  const body = document.createElement("div");
  body.className = "record-item__body";

  const name = document.createElement("span");
  name.className = "record-item__name";
  name.textContent = record.name;

  const title = document.createElement("h3");
  title.className = "record-item__title";
  title.textContent = record.title;
  body.append(name, title);

  if (record.description) {
    const description = document.createElement("p");
    description.className = "record-item__description";
    description.textContent = record.description;
    body.append(description);
  }

  const actions = document.createElement("div");
  actions.className = "record-item__actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "icon-btn";
  editButton.dataset.action = "edit";
  editButton.title = "Editar";
  editButton.setAttribute("aria-label", `Editar ${record.title}`);
  editButton.textContent = "Editar";

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "icon-btn icon-btn--danger";
  deleteButton.dataset.action = "delete";
  deleteButton.title = "Eliminar";
  deleteButton.setAttribute("aria-label", `Eliminar ${record.title}`);
  deleteButton.textContent = "Eliminar";

  actions.append(editButton, deleteButton);
  item.append(activeLabel, body, actions);
  return item;
}

function renderRecords(records) {
  activeList.replaceChildren();
  inactiveList.replaceChildren();

  const activeRecords = records.filter((record) => record.active);
  const inactiveRecords = records.filter((record) => !record.active);

  activeRecords.forEach((record) => activeList.append(createRecordElement(record)));
  inactiveRecords.forEach((record) => inactiveList.append(createRecordElement(record)));

  countActive.textContent = activeRecords.length;
  countInactive.textContent = inactiveRecords.length;
  emptyMessage.hidden = records.length !== 0;
}

async function loadRecords() {
  try {
    hideStatus();
    const records = await apiRequest(API_BASE_URL);
    if (!Array.isArray(records)) {
      throw new Error("La API devolvió una lista de registros no válida.");
    }
    renderRecords(records);
  } catch (error) {
    showStatus(`No se pudieron cargar los registros: ${error.message}`, "error");
  }
}

async function createRecord(name, title, description) {
  return apiRequest(API_BASE_URL, {
    method: "POST",
    body: JSON.stringify({ name, title, description }),
  });
}

async function updateRecord(id, changes) {
  return apiRequest(`${API_BASE_URL}/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(changes),
  });
}

async function deleteRecord(id) {
  return apiRequest(`${API_BASE_URL}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

recordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  if (!name || !title || !description) return;

  const submitButton = recordForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await createRecord(name, title, description);
    recordForm.reset();
    nameInput.focus();
    await loadRecords();
  } catch (error) {
    showStatus(`No se pudo crear el registro: ${error.message}`, "error");
  } finally {
    submitButton.disabled = false;
  }
});

function findRecordListItem(target) {
  return target.closest(".record-item");
}

async function handleListClick(event) {
  const item = findRecordListItem(event.target);
  if (!item) return;

  const id = item.dataset.id;
  const checkbox = event.target.closest(".record-item__checkbox");
  const actionButton = event.target.closest("[data-action]");

  if (checkbox) {
    checkbox.disabled = true;
    try {
      await updateRecord(id, { active: checkbox.checked });
      await loadRecords();
    } catch (error) {
      checkbox.checked = !checkbox.checked;
      checkbox.disabled = false;
      showStatus(`No se pudo actualizar el estado: ${error.message}`, "error");
    }
    return;
  }

  if (!actionButton) return;

  if (actionButton.dataset.action === "delete") {
    if (!window.confirm("¿Eliminar este registro? Esta acción no se puede deshacer.")) return;
    actionButton.disabled = true;
    try {
      await deleteRecord(id);
      await loadRecords();
    } catch (error) {
      actionButton.disabled = false;
      showStatus(`No se pudo eliminar el registro: ${error.message}`, "error");
    }
  }

  if (actionButton.dataset.action === "edit") {
    actionButton.disabled = true;
    try {
      const record = await apiRequest(`${API_BASE_URL}/${encodeURIComponent(id)}`);
      openEditModal(record);
    } catch (error) {
      showStatus(`No se pudo cargar el registro: ${error.message}`, "error");
    } finally {
      actionButton.disabled = false;
    }
  }
}

activeList.addEventListener("click", handleListClick);
inactiveList.addEventListener("click", handleListClick);

function openEditModal(record) {
  editIdInput.value = record._id;
  editNameInput.value = record.name;
  editTitleInput.value = record.title;
  editDescriptionInput.value = record.description;
  editActiveInput.checked = record.active;
  editModal.hidden = false;
  editNameInput.focus();
}

function closeEditModal() {
  editModal.hidden = true;
  editForm.reset();
}

editModal.querySelectorAll("[data-close-modal]").forEach((element) => {
  element.addEventListener("click", closeEditModal);
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = editIdInput.value;
  const name = editNameInput.value.trim();
  const title = editTitleInput.value.trim();
  const description = editDescriptionInput.value.trim();
  if (!name || !title || !description) return;

  const submitButton = editForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await updateRecord(id, {
      name,
      title,
      description,
      active: editActiveInput.checked,
    });
    closeEditModal();
    await loadRecords();
  } catch (error) {
    showStatus(`No se pudo editar el registro: ${error.message}`, "error");
  } finally {
    submitButton.disabled = false;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !editModal.hidden) closeEditModal();
});

loadRecords();
