// ============================================================
// PAINT SHELF
// ============================================================

const paintList = document.getElementById("paint-list");
const paintMessage = document.getElementById("paint-message");
const paintTools = document.getElementById("paint-tools");
const searchInput = document.getElementById("paint-search");
const sortSelect = document.getElementById("paint-sort");
const showButtons = paintTools.querySelectorAll("[data-show]");

const editDialog = document.getElementById("edit-dialog");
const editForm = document.getElementById("edit-form");
const editError = document.getElementById("edit-error");
const codeInput = document.getElementById("edit-code");
const nameInput = document.getElementById("edit-name");
const brandInput = document.getElementById("edit-brand");

const pageOptions = new URLSearchParams(window.location.search);

let paints = [];
let currentEditId = null;
let onlyLow = pageOptions.get("show") === "low";


async function loadPaints() {
    try {
        paints = await getItems(PAINTS);
    } catch (error) {
        console.error("Could not read saved paints:", error);
        showNotice(paintMessage, "Your paints could not be loaded. Please close the app and open it again.");
        return;
    }

    renderPaintList();
}


// "xf1" also finds "XF-1"
function simplify(text) {
    return text.toLowerCase().replace(/[\s.-]/g, "");
}


function comparePaints(a, b) {
    if (sortSelect.value === "newest") {
        return b.id - a.id;
    }

    // Numeric order puts X-2 before X-10. Paints without a code go last.
    const field = sortSelect.value;
    if (!a[field] !== !b[field]) {
        return a[field] ? -1 : 1;
    }
    return a[field].localeCompare(b[field], undefined, { numeric: true });
}


function renderPaintList() {
    const query = simplify(searchInput.value);
    const lowCount = paints.filter(isRunningLow).length;

    const shown = paints.filter(function (paint) {
        return (!onlyLow || isRunningLow(paint)) &&
            [paint.code, paint.name, paint.brand].some(function (text) {
                return simplify(text).includes(query);
            });
    }).sort(comparePaints);

    paintTools.hidden = paints.length === 0;

    showButtons.forEach(function (button) {
        const isLow = button.dataset.show === "low";
        button.textContent = isLow ? `Running low (${lowCount})` : `All (${paints.length})`;
        button.setAttribute("aria-pressed", String(isLow === onlyLow));
    });

    if (paints.length === 0) {
        showNotice(paintMessage, "No paints on the shelf yet.", {
            label: "Add your first paint",
            href: "upload-paint.html"
        });
    } else if (shown.length === 0) {
        showNotice(paintMessage, query ? "No paints match your search." : "Nothing is running low.");
    } else {
        showNotice(paintMessage, "");
    }

    paintList.replaceChildren(...shown.map(function (paint) {
        const item = makePaintItem(paint);
        item.addEventListener("click", function () {
            openEditDialog(paint.id);
        });
        return item;
    }));
}


searchInput.addEventListener("input", renderPaintList);
sortSelect.addEventListener("change", renderPaintList);

showButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        onlyLow = button.dataset.show === "low";
        renderPaintList();
    });
});


// ============================================================
// EDIT
// ============================================================

function findPaint(id) {
    return paints.find(function (paint) {
        return paint.id === id;
    });
}


function updateEditJar() {
    document.getElementById("edit-jar").replaceChildren(
        makeJar(codeInput.value, readFullness(editForm))
    );
}


function openEditDialog(id) {
    const paint = findPaint(id);

    if (!paint) {
        return;
    }

    currentEditId = id;
    brandInput.value = paint.brand;
    codeInput.value = paint.code;
    nameInput.value = paint.name;
    setFullness(editForm, paint.fullness);
    editError.textContent = "";
    updateEditJar();
    editDialog.showModal();
}


editForm.addEventListener("input", updateEditJar);
closeOnBackdrop(editDialog);

document.getElementById("close-edit").addEventListener("click", function () {
    editDialog.close();
});


editForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const paint = findPaint(currentEditId);
    const updatedPaint = {
        ...paint,
        brand: brandInput.value.trim(),
        code: codeInput.value.trim().toUpperCase(),
        name: nameInput.value.trim(),
        fullness: readFullness(editForm) || paint.fullness
    };

    if (!updatedPaint.code && !updatedPaint.name) {
        editError.textContent = "Type in a color code or a color name.";
        return;
    }

    try {
        await saveItem(PAINTS, updatedPaint);
    } catch (error) {
        console.error("Could not save paint:", error);
        editError.textContent = saveErrorMessage(error);
        return;
    }

    editDialog.close();
    showToast("Paint updated.");
    loadPaints();
});


document.getElementById("delete-paint").addEventListener("click", async function () {
    const paint = findPaint(currentEditId);
    const confirmed = await askConfirm({
        title: "Delete this paint?",
        text: `${[paint.code, paint.name].filter(Boolean).join(" ")} will be removed from your shelf.`,
        confirmLabel: "Delete",
        danger: true
    });

    if (!confirmed) {
        return;
    }

    try {
        await deleteItem(PAINTS, currentEditId);
    } catch (error) {
        console.error("Could not delete paint:", error);
        editError.textContent = "Not deleted: something went wrong. Please try again.";
        return;
    }

    editDialog.close();
    showToast("Paint deleted.");
    loadPaints();
});


// ============================================================
// START
// ============================================================

loadPaints().then(function () {
    if (pageOptions.has("edit")) {
        openEditDialog(Number(pageOptions.get("edit")));

        // Reloading the page should not open the sheet again
        history.replaceState(null, "", window.location.pathname + (onlyLow ? "?show=low" : ""));
    }
});
onReturn(loadPaints);
