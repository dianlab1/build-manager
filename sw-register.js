let swRegistration = null;

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").then(function (registration) {
        swRegistration = registration;

        // An update may have finished downloading on a page that is gone now
        if (registration.waiting && navigator.serviceWorker.controller) {
            promptUserToUpdate(registration.waiting);
        }

        registration.addEventListener("updatefound", function () {
            let newWorker = registration.installing;

            newWorker.addEventListener("statechange", function () {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                    promptUserToUpdate(newWorker);
                }
            });
        });
    }).catch(function (err) {
        console.error("Service worker registration failed:", err);
    });

    // The very first install also takes control, but there is nothing to reload for
    let refreshing = !navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
    });
}

function promptUserToUpdate(worker) {
    // Updating reloads the page, so don't offer it while someone is adding an item
    if (document.body.dataset.page === "add") {
        return;
    }

    showToast("A new version of the app is ready.", {
        label: "Update",
        run: function () {
            worker.postMessage({ type: "SKIP_WAITING" });
        }
    });
}

function checkForUpdates() {
    if (!swRegistration) {
        showToast("App isn't ready yet — try again in a moment.");
        return;
    }

    // An update that was turned down earlier is still ready to go
    if (swRegistration.waiting) {
        promptUserToUpdate(swRegistration.waiting);
        return;
    }

    swRegistration.update().then(function () {
        // A new version announces itself once it has downloaded
        if (!swRegistration.installing && !swRegistration.waiting) {
            showToast("You have the latest version.");
        }
    }).catch(function () {
        showToast("Couldn't check for updates. Are you online?");
    });
}

let updateBtn = document.getElementById("check-update");
if (updateBtn) {
    updateBtn.addEventListener("click", checkForUpdates);
}