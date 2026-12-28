document.getElementById('back').addEventListener("click", function () {
    window.location.href = "index.html";
});

let buildList = document.querySelector("#build-list");
let currentEditId = null;
let builds = [];

async function renderBuildList() {
    try {
        builds = await getItems(BUILDS);
    } catch (error) {
        console.error("Could not read saved builds:", error);
        buildList.textContent = "Your builds could not be loaded. Please close the app and open it again.";
        return;
    }

    buildList.innerHTML = "";

    builds.forEach(function (build) {
        let buildItem = document.createElement("div");
        buildItem.classList.add("build-item");
        buildItem.setAttribute("data-id", build.id);

        let heading = document.createElement("h3");
        heading.textContent = build.name;
        buildItem.appendChild(heading);

        if (build.image) {
            let photo = document.createElement("img");
            photo.src = build.image;
            photo.alt = build.name;
            buildItem.appendChild(photo);
        }

        buildList.appendChild(buildItem);

        buildItem.addEventListener("click", function () {
            openEditModal(build.id);
        });
    });
}

renderBuildList();

function closeEditModal() {
    document.getElementById("edit-modal").classList.add("hidden");
}

document.getElementById("close-edit").addEventListener("click", closeEditModal);

function findBuild(id) {
    return builds.find(function (build) {
        return build.id === id;
    });
}

function openEditModal(id) {
    let buildToEdit = findBuild(id);

    currentEditId = id;

    document.getElementById("edit-build-name").value = buildToEdit.name;

    document.getElementById("edit-modal").classList.remove("hidden");
}

document.getElementById("save-edit").addEventListener("click", async function () {
    let updatedBuild = {
        ...findBuild(currentEditId),
        name: document.getElementById("edit-build-name").value
    };

    try {
        await saveItem(BUILDS, updatedBuild);
    } catch (error) {
        console.error("Could not save build:", error);
        alert(saveErrorMessage(error));
        return;
    }

    closeEditModal();
    renderBuildList();
});

document.getElementById("delete-build").addEventListener("click", async function () {
    let confirmed = confirm("Are you sure you want to delete this build?");

    if (!confirmed) {
        return;
    }

    try {
        await deleteItem(BUILDS, currentEditId);
    } catch (error) {
        console.error("Could not delete build:", error);
        alert("Not deleted: something went wrong. Please try again.");
        return;
    }

    closeEditModal();
    renderBuildList();
});
