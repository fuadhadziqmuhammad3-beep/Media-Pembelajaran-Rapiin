
type AuthMode = "login" | "register";

const loginTab = document.querySelector<HTMLButtonElement>(
    "#login-tab"
);

const registerTab = document.querySelector<HTMLButtonElement>(
    "#register-tab"
);

const form = document.querySelector<HTMLFormElement>(
    "#auth-form"
);

const title = document.querySelector<HTMLHeadingElement>(
    "#form-title"
);

const description = document.querySelector<HTMLParagraphElement>(
    "#form-description"
);

const submitButton = document.querySelector<HTMLButtonElement>(
    "#submit-button"
);

const passwordInput = document.querySelector<HTMLInputElement>(
    "#password"
);

const confirmInput = document.querySelector<HTMLInputElement>(
    "#confirm-password"
);

const confirmGroup = document.querySelector<HTMLDivElement>(
    "#confirm-group"
);

const forgotWrapper = document.querySelector<HTMLDivElement>(
    "#forgot-wrapper"
);

const message = document.querySelector<HTMLParagraphElement>(
    "#form-message"
);

const forgotButton = document.querySelector<HTMLButtonElement>(
    "#forgot-password"
);

// Pastikan seluruh elemen HTML tersedia.
if (
    !loginTab ||
    !registerTab ||
    !form ||
    !title ||
    !description ||
    !submitButton ||
    !passwordInput ||
    !confirmInput ||
    !confirmGroup ||
    !forgotWrapper ||
    !message ||
    !forgotButton
) {
    throw new Error(
        "Elemen formulir tidak ditemukan. Periksa kembali frontend.html."
    );
}

let currentMode: AuthMode = "login";

// Mengubah tampilan antara Masuk dan Daftar.
function setMode(mode: AuthMode): void {
    currentMode = mode;

    const isLogin = mode === "login";

    loginTab.classList.toggle("active", isLogin);
    registerTab.classList.toggle("active", !isLogin);

    loginTab.setAttribute("aria-selected", String(isLogin));
    registerTab.setAttribute("aria-selected", String(!isLogin));

    title.textContent = isLogin
        ? "Masuk ke Akunmu"
        : "Buat Akun Baru";

    description.textContent = isLogin
        ? "Progres belajarmu tersimpan di akun ini"
        : "Daftar untuk mulai perjalanan belajarmu";

    submitButton.textContent = isLogin ? "Masuk" : "Daftar";

    passwordInput.autocomplete = isLogin
        ? "current-password"
        : "new-password";

    confirmGroup.classList.toggle("hidden", isLogin);
    confirmInput.required = !isLogin;

    forgotWrapper.classList.toggle("hidden", !isLogin);

    message.textContent = "";
    message.className = "form-message";

    form.reset();
}

// Event untuk tab.
loginTab.addEventListener("click", () => {
    setMode("login");
});

registerTab.addEventListener("click", () => {
    setMode("register");
});

// Menangani pengiriman formulir.
form.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();

    message.textContent = "";
    message.className = "form-message";

    // Validasi konfirmasi kata sandi saat mendaftar.
    if (
        currentMode === "register" &&
        passwordInput.value !== confirmInput.value
    ) {
        message.textContent =
            "Konfirmasi kata sandi tidak cocok.";

        message.classList.add("error");
        confirmInput.focus();

        return;
    }

    // Backend belum dihubungkan.
    message.textContent = currentMode === "login"
        ? "Formulir valid. Login belum terhubung ke server."
        : "Formulir valid. Registrasi belum terhubung ke server.";

    message.classList.add("info");
});

// Tombol lupa kata sandi.
forgotButton.addEventListener("click", () => {
    message.textContent =
        "Fitur pemulihan kata sandi akan dihubungkan ke server.";

    message.className = "form-message info";
});
