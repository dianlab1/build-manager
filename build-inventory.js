// ============================================================
// BUILD GALLERY
// ============================================================

const buildList = document.getElementById("build-list");
const buildMessage = document.getElementById("build-message");

const editDialog = document.getElementById("edit-dialog");
const editForm = document.getElementById("edit-form");
const editError = document.getElementById("edit-error");
const editPhoto = document.getElementById("edit-photo");
const nameInput = document.getElementById("edit-build-name");

const pageOptions = new URLSearchParams(window.location.search);

let builds = [];
let currentEditId = null;


async function loadBuilds() {
    try {
        builds = await getItems(BUILDS);
    } catch (error) {
        console.error("Could not read saved builds:", error);
        showNotice(buildMessage, "Your builds could not be loaded. Please close the app and open it again.");
        return;
    }

    // Newest first
    builds.sort(function (a, b) {
        return b.id - a.id;
    });

    if (builds.length === 0) {
        showNotice(buildMessage, "No builds in the gallery yet.", {
            label: "Add your first build",
            href: "upload-build.html"
        });
    } else {
        showNotice(buildMessage, "");
    }

    buildList.replaceChildren(...builds.map(function (build) {
        const item = makeBuildItem(build);
        item.addEventListener("click", function () {
            openEditDialog(build.id);
        });
        return item;
    }));
}


// ============================================================
// EDIT
// ============================================================

function findBuild(id) {
    return builds.find(function (build) {
        return build.id === id;
    });
}


function openEditDialog(id) {
    const build = findBuild(id);

    if (!build) {
        return;
    }

    currentEditId = id;
    nameInput.value = build.name;
    editError.textContent = "";

    editPhoto.hidden = !build.image;
    if (build.image) {
        editPhoto.src = build.image;
        editPhoto.alt = build.name || "Unnamed build";
    } else {
        editPhoto.removeAttribute("src");
    }

    editDialog.showModal();
}


closeOnBackdrop(editDialog);

document.getElementById("close-edit").addEventListener("click", function () {
    editDialog.close();
});


editForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    try {
        await saveItem(BUILDS, {
            ...findBuild(currentEditId),
            name: nameInput.value.trim()
        });
    } catch (error) {
        console.error("Could not save build:", error);
        editError.textContent = saveErrorMessage(error);
        return;
    }

    editDialog.close();
    showToast("Build updated.");
    loadBuilds();
});


document.getElementById("delete-build").addEventListener("click", async function () {
    const confirmed = await askConfirm({
        title: "Delete this build?",
        text: `${findBuild(currentEditId).name || "This build"} and its photo will be removed.`,
        confirmLabel: "Delete",
        danger: true
    });

    if (!confirmed) {
        return;
    }

    try {
        await deleteItem(BUILDS, currentEditId);
    } catch (error) {
        console.error("Could not delete build:", error);
        editError.textContent = "Not deleted: something went wrong. Please try again.";
        return;
    }

    editDialog.close();
    showToast("Build deleted.");
    loadBuilds();
});


// ============================================================
// START
// ============================================================

loadBuilds().then(function () {
    if (pageOptions.has("edit")) {
        openEditDialog(Number(pageOptions.get("edit")));

        // Reloading the page should not open the sheet again
        history.replaceState(null, "", window.location.pathname);
    }
});
onReturn(loadBuilds);
