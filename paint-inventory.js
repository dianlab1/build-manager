document.getElementById('back').addEventListener("click", function () {
    window.location.href = "index.html";
});

let paintList = document.querySelector("#paint-list");
let currentEditId = null;
let paints = [];

async function renderPaintList() {
    try {
        paints = await getItems(PAINTS);
    } catch (error) {
        console.error("Could not read saved paints:", error);
        paintList.textContent = "Your paints could not be loaded. Please close the app and open it again.";
        return;
    }

    paintList.innerHTML = "";

    paints.forEach(function (paint) {
        let paintItem = document.createElement("div");
        paintItem.classList.add("paint-item");
        paintItem.setAttribute("data-id", paint.id);
        paintItem.innerHTML = `
        <div id="paint-inv-head">
            <div class="color-swatch"></div>
            <h3></h3>
        </div>
            <p><strong>Code:</strong> <span class="paint-code"></span></p>
            <p><strong>Name:</strong> <span class="paint-name"></span></p>
            <p><strong>Fullness:</strong> <span class="paint-fullness"></span></p>
        `;

        // Filled in as plain text, so typed or restored text is never run as HTML
        paintItem.querySelector(".color-swatch").style.backgroundColor = codeToHex[paint.code] || "#cccccc";
        paintItem.querySelector("h3").textContent = paint.brand;
        paintItem.querySelector(".paint-code").textContent = paint.code;
        paintItem.querySelector(".paint-name").textContent = paint.name;
        paintItem.querySelector(".paint-fullness").textContent = paint.fullness;

        paintList.appendChild(paintItem);

        paintItem.addEventListener("click", function () {
            openEditModal(paint.id);
        });
    });
}

renderPaintList();

function closeEditModal() {
    document.getElementById("edit-modal").classList.add("hidden");
}

document.getElementById("close-edit").addEventListener("click", closeEditModal);

function findPaint(id) {
    return paints.find(function (paint) {
        return paint.id === id;
    });
}

function openEditModal(id) {
    let paintToEdit = findPaint(id);

    currentEditId = id;

    document.getElementById("edit-brand").value = paintToEdit.brand;
    document.getElementById("edit-code").value = paintToEdit.code;
    document.getElementById("edit-name").value = paintToEdit.name;
    document.getElementById("edit-fullness").value = paintToEdit.fullness;

    document.getElementById("edit-modal").classList.remove("hidden");
}

document.getElementById("save-edit").addEventListener("click", async function () {
    let updatedPaint = {
        ...findPaint(currentEditId),
        brand: document.getElementById("edit-brand").value,
        code: document.getElementById("edit-code").value.trim().toUpperCase(),
        name: document.getElementById("edit-name").value,
        fullness: document.getElementById("edit-fullness").value
    };

    try {
        await saveItem(PAINTS, updatedPaint);
    } catch (error) {
        console.error("Could not save paint:", error);
        alert(saveErrorMessage(error));
        return;
    }

    closeEditModal();
    renderPaintList();
});

document.getElementById("delete-paint").addEventListener("click", async function () {
    let confirmed = confirm("Are you sure you want to delete this paint?");

    if (!confirmed) {
        return;
    }

    try {
        await deleteItem(PAINTS, currentEditId);
    } catch (error) {
        console.error("Could not delete paint:", error);
        alert("Not deleted: something went wrong. Please try again.");
        return;
    }

    closeEditModal();
    renderPaintList();
});
