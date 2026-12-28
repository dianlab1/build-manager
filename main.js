// ============================================================
// HOME
// ============================================================

const homeMessage = document.getElementById("home-message");


function showTotal(name, count) {
    document.getElementById(name + "-total").textContent = count;
    document.getElementById(name + "-total-label").textContent =
        count === 1 ? name : name + "s";
}


async function renderHome() {
    let paints;
    let builds;

    try {
        paints = await getItems(PAINTS);
        builds = await getItems(BUILDS);
    } catch (error) {
        console.error("Could not read the collection:", error);
        showNotice(homeMessage, "Your collection could not be loaded. Please close the app and open it again.");
        return;
    }

    showTotal("paint", paints.length);
    showTotal("build", builds.length);

    showNotice(
        homeMessage,
        paints.length + builds.length === 0
            ? "Your shelves are empty. Add your first paint by scanning its label or typing its code."
            : ""
    );

    const low = paints.filter(isRunningLow).sort(function (a, b) {
        return FILL_LEVELS[a.fullness] - FILL_LEVELS[b.fullness];
    });

    document.getElementById("low-section").hidden = low.length === 0;
    document.getElementById("low-list").replaceChildren(
        ...low.slice(0, 12).map(function (paint) {
            const item = makePaintItem(paint);
            item.addEventListener("click", function () {
                window.location.href = "paint-inventory.html?show=low&edit=" + paint.id;
            });
            return item;
        })
    );

    const latest = builds.sort(function (a, b) {
        return b.id - a.id;
    });

    document.getElementById("latest-section").hidden = latest.length === 0;
    document.getElementById("latest-list").replaceChildren(
        ...latest.slice(0, 6).map(function (build) {
            const item = makeBuildItem(build);
            item.addEventListener("click", function () {
                window.location.href = "build-inventory.html?edit=" + build.id;
            });
            return item;
        })
    );
}

renderHome();
onReturn(renderHome);
