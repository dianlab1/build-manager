// ============================================================
// SHARED INTERFACE PARTS
// Messages, questions, paint jars and build photos
// ============================================================

// How high the paint stands in the jar
const FILL_LEVELS = {
    Full: 0.9,
    Half: 0.5,
    Low: 0.2,
    Empty: 0
};


// ============================================================
// MESSAGES
// ============================================================

let toastTimer = null;

// A short message above the menu. With an action it stays until it is answered.
function showToast(text, action) {
    let toast = document.getElementById("toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.setAttribute("role", "status");
        document.body.appendChild(toast);
    }

    clearTimeout(toastTimer);
    toast.textContent = "";

    const message = document.createElement("span");
    message.textContent = text;
    toast.appendChild(message);
    toast.classList.add("showing");

    function hide() {
        toast.classList.remove("showing");
        toast.textContent = "";
    }

    if (!action) {
        toastTimer = setTimeout(hide, 4500);
        return;
    }

    [["Later", null], [action.label, action.run]].forEach(function ([label, run]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", function () {
            hide();
            if (run) {
                run();
            }
        });
        toast.appendChild(button);
    });
}


// Resolves to true only when the person taps the confirm button
function askConfirm({ title, text, confirmLabel, danger }) {
    return new Promise(function (resolve) {
        const dialog = document.createElement("dialog");
        dialog.className = "sheet";
        dialog.setAttribute("aria-labelledby", "confirm-title");
        dialog.innerHTML = `
            <form method="dialog">
                <h2 id="confirm-title"></h2>
                <p></p>
                <div class="sheet-buttons">
                    <button class="button" value="no" autofocus>Cancel</button>
                    <button class="button" value="yes"></button>
                </div>
            </form>
        `;

        dialog.querySelector("h2").textContent = title;
        dialog.querySelector("p").textContent = text;

        const confirmButton = dialog.querySelector("[value=yes]");
        confirmButton.textContent = confirmLabel;
        confirmButton.classList.add(danger ? "danger" : "primary");

        dialog.addEventListener("close", function () {
            dialog.remove();
            resolve(dialog.returnValue === "yes");
        });

        document.body.appendChild(dialog);
        dialog.showModal();
    });
}


// ============================================================
// PAINT JARS
// ============================================================

// Draws a jar in the paint's color, filled as far as the paint goes
function makeJar(code, fullness) {
    const color = codeToHex[(code || "").trim().toUpperCase()];
    const level = FILL_LEVELS[fullness] ?? FILL_LEVELS.Full;
    const top = 74 - 44 * level;

    // XF paints are flat, so their jars get no gloss
    const isFlat = /^XF-/i.test((code || "").trim());

    const jar = document.createElement("div");
    jar.className = "jar";
    jar.setAttribute("aria-hidden", "true");

    // Only fixed numbers and colors from our own list go into this markup
    jar.innerHTML = `
        <svg viewBox="0 0 72 80">
            <path class="jar-glass" d="M14 23h44q8 2 8 10v35q0 9-9 9H15q-9 0-9-9V33q0-8 8-10z"/>
            ${color ? `<path fill="${color}" opacity=".1" d="M9 30h54v37q0 7-7 7H16q-7 0-7-7z"/>` : ""}
            ${level ? `<path class="jar-paint" fill="${color || "#8d8a84"}" d="M9 ${top}h54v${Math.max(0, 67 - top)}q0 7-7 7H16q-7 0-7-7z"/>
            <path fill="#fff" opacity=".28" d="M9 ${top}h54v2H9z"/>`
                : `<path stroke="${color || "#8d8a84"}" stroke-width="3" stroke-linecap="round" d="M15 72h42"/>`}
            ${color || !level || !(code || "").trim() ? "" : `<text x="36" y="59" text-anchor="middle">?</text>`}
            <path fill="#fff" opacity="${isFlat ? ".12" : ".42"}" d="M13 34q0-4 4-4h3v38h-3q-4 0-4-4z"/>
            <path class="jar-lid" d="M15 3h42q3 0 3 3v17H12V6q0-3 3-3z"/>
            <path class="jar-ridges" d="M18 9v11M24 9v11M30 9v11M36 9v11M42 9v11M48 9v11M54 9v11"/>
        </svg>
    `;

    return jar;
}


// A jar standing on the shelf with its label underneath
function makePaintItem(paint) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "paint-item";

    const niche = document.createElement("span");
    niche.className = "niche";
    niche.appendChild(makeJar(paint.code, paint.fullness));

    const code = document.createElement("strong");
    code.textContent = paint.code || paint.name;

    const name = document.createElement("span");
    name.className = "paint-name";
    name.textContent = paint.code ? paint.name : "";

    item.append(niche, code, name);

    if (paint.brand && paint.brand.trim().toLowerCase() !== "tamiya") {
        const brand = document.createElement("span");
        brand.className = "paint-brand";
        brand.textContent = paint.brand;
        item.appendChild(brand);
    }

    const left = document.createElement("span");
    left.className = isRunningLow(paint) ? "paint-left low" : "paint-left";
    left.textContent = paint.fullness;
    item.appendChild(left);

    return item;
}


function isRunningLow(paint) {
    return paint.fullness === "Low" || paint.fullness === "Empty";
}


function readFullness(form) {
    const chosen = form.querySelector("[name=fullness]:checked");
    return chosen ? chosen.value : null;
}


function setFullness(form, fullness) {
    form.querySelectorAll("[name=fullness]").forEach(function (input) {
        input.checked = input.value === fullness;
    });
}


// ============================================================
// BUILD PHOTOS
// ============================================================

function makeBuildItem(build) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "build-item";

    if (build.image) {
        const photo = document.createElement("img");
        photo.src = build.image;
        photo.alt = "";
        photo.decoding = "async";
        item.appendChild(photo);
    } else {
        const blank = document.createElement("span");
        blank.className = "no-photo";
        blank.textContent = "No photo";
        item.appendChild(blank);
    }

    const name = document.createElement("strong");
    name.textContent = build.name || "Unnamed build";
    item.appendChild(name);

    return item;
}


// ============================================================
// LISTS AND DIALOGS
// ============================================================

// Shows a message in a list's place, with an optional link below it
function showNotice(element, text, link) {
    element.textContent = text;
    element.hidden = !text;

    if (text && link) {
        const anchor = document.createElement("a");
        anchor.className = "button primary";
        anchor.href = link.href;
        anchor.textContent = link.label;
        element.appendChild(anchor);
    }
}


// Tapping the dark area around a sheet closes it
function closeOnBackdrop(dialog) {
    dialog.addEventListener("click", function (event) {
        if (event.target === dialog) {
            dialog.close();
        }
    });
}


// The browser may bring a page back from memory with an old list on it
function onReturn(refresh) {
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            refresh();
        }
    });
}
