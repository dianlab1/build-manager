// ============================================================
// BACK UP / RESTORE
// ============================================================

const BACKUP_APP = "hobby-lair";
const restoreInput = document.getElementById("restore-file");


document.getElementById("backup").addEventListener("click", async function () {
    try {
        const paints = await getItems(PAINTS);
        const builds = await getItems(BUILDS);

        if (paints.length + builds.length === 0) {
            showToast("There is nothing to back up yet.");
            return;
        }

        const text = JSON.stringify({
            app: BACKUP_APP,
            version: 1,
            paints: paints,
            builds: builds
        });
        const now = new Date();
        const day = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");

        await deliverFile(
            new File([text], `hobby-lair-backup-${day}.json`, { type: "application/json" })
        );
    } catch (error) {
        console.error("Backup failed:", error);
        showToast("The backup could not be made. Please try again.");
    }
});


async function deliverFile(file) {
    // Downloads are unreliable in iPhone and iPad home screen apps,
    // so use the share sheet there (it offers "Save to Files")
    const isAppleMobile =
        /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (isAppleMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file] });
            return;
        } catch (error) {
            if (error.name === "AbortError") {
                return;
            }
        }
    }

    const link = document.createElement("a");
    const url = URL.createObjectURL(file);

    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 60000);
}


document.getElementById("restore").addEventListener("click", function () {
    restoreInput.click();
});


restoreInput.addEventListener("change", async function () {
    const file = restoreInput.files[0];

    // Lets the same file be chosen again later
    restoreInput.value = "";

    if (!file) {
        return;
    }

    let backup;

    try {
        backup = readBackup(await file.text());
    } catch (error) {
        console.error("Unreadable backup:", error);
        showToast("This file is not a Hobby Lair backup.");
        return;
    }

    const confirmed = await askConfirm({
        title: "Restore this backup?",
        text: `It holds ${backup.paints.length} paint(s) and ${backup.builds.length} build(s). ` +
            "Other items stay. Items that are also in the backup go back to their backed-up version.",
        confirmLabel: "Restore"
    });

    if (!confirmed) {
        return;
    }

    try {
        await saveItems({ [PAINTS]: backup.paints, [BUILDS]: backup.builds });
        showToast("Backup restored.");
        renderHome();
    } catch (error) {
        console.error("Restore failed:", error);
        showToast(saveErrorMessage(error));
    }
});


// Keeps only the fields the app knows, so a damaged file can't break the lists
function readBackup(text) {
    const data = JSON.parse(text);

    if (data.app !== BACKUP_APP || !Array.isArray(data.paints) || !Array.isArray(data.builds)) {
        throw new Error("Wrong file format");
    }

    return {
        paints: data.paints.map(function (paint) {
            return {
                id: readId(paint.id),
                brand: String(paint.brand || ""),
                code: String(paint.code || ""),
                name: String(paint.name || ""),
                image: readImage(paint.image),
                fullness: String(paint.fullness || "Full")
            };
        }),
        builds: data.builds.map(function (build) {
            return {
                id: readId(build.id),
                name: String(build.name || ""),
                image: readImage(build.image)
            };
        })
    };
}


function readId(id) {
    if (!Number.isFinite(id)) {
        throw new Error("Item without an id");
    }

    return id;
}


function readImage(image) {
    return typeof image === "string" && image.startsWith("data:image/") ? image : "";
}
