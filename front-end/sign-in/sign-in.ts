
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
    throw new Error("Elemen #app tidak ditemukan.");
}

app.innerHTML = `
    <main class="auth-page">

        <section class="intro-panel">
            <div class="intro-top-line"></div>

            <div class="intro-content">
                <h1>
                    Belajar sorting<br />
                    dengan website<br />
                    interaktif.
                </h1>

                <p>
                    Empat algoritma, animasi langkah demi langkah,
                    kuis kode C, dan soal deret lepas
                </p>
            </div>

            <footer class="intro-footer">
                <span>Web Interaktif&nbsp; 2026</span>
                <span class="copyright">©</span>
            </footer>
        </section>

        <section class="form-panel">
            <div class="auth-card">

                <div class="auth-tabs" role="tablist"
                    aria-label="Pilihan autentikasi">

                    <button
                        type="button"
                        class="tab-button active"
                        id="login-tab"
                        role="tab"
                        aria-selected="true"
                        aria-controls="auth-form"
                    >
                        Masuk
                    </button>

                    <button
                        type="button"
                        class="tab-button"
                        id="register-tab"
                        role="tab"
                        aria-selected="false"
                        aria-controls="auth-form"
                    >
                        Daftar
                    </button>
                </div>

                <div class="auth-heading">
                    <h2 id="form-title">Masuk ke Akunmu</h2>
                    <p id="form-description">
                        Progres belajarmu tersimpan di akun ini
                    </p>
                </div>

                <form id="auth-form">
                    <div class="form-group">
                        <label for="email">Email</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            autocomplete="email"
                            required
                        />
                    </div>

                    <div class="form-group">
                        <label for="password">Kata Sandi</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            autocomplete="current-password"
                            required
                            minlength="8"
                        />
                    </div>

                    <div class="form-group hidden" id="confirm-group">
                        <label for="confirm-password">
                            Konfirmasi Kata Sandi
                        </label>
                        <input
                            type="password"
                            id="confirm-password"
                            name="confirm-password"
                            autocomplete="new-password"
                            minlength="8"
                        />
                    </div>

                    <button class="submit-button" type="submit"
                        id="submit-button">
                        Masuk
                    </button>

                    <p class="form-message" id="form-message"
                        role="status" aria-live="polite"></p>
                </form>

                <div class="forgot-wrapper" id="forgot-wrapper">
                    <button type="button" class="forgot-link"
                        id="forgot-password">
                        Lupa kata sandi?
                    </button>
                </div>

            </div>
        </section>

    </main>
`;

const loginTab =
    document.querySelector<HTMLButtonElement>("#login-tab")!;

const registerTab =
    document.querySelector<HTMLButtonElement>("#register-tab")!;

const form =
    document.querySelector<HTMLFormElement>("#auth-form")!;

const title =
    document.querySelector<HTMLHeadingElement>("#form-title")!;

const description =
    document.querySelector<HTMLParagraphElement>(
        "#form-description"
    )!;

const submitButton =
    document.querySelector<HTMLButtonElement>("#submit-button")!;

const passwordInput =
    document.querySelector<HTMLInputElement>("#password")!;

const confirmInput =
    document.querySelector<HTMLInputElement>("#confirm-password")!;

const confirmGroup =
    document.querySelector<HTMLDivElement>("#confirm-group")!;

const forgotWrapper =
    document.querySelector<HTMLDivElement>("#forgot-wrapper")!;

const message =
    document.querySelector<HTMLParagraphElement>("#form-message")!;

type AuthMode = "login" | "register";

let currentMode: AuthMode = "login";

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

loginTab.addEventListener("click", () => setMode("login"));

registerTab.addEventListener("click", () => setMode("register"));

form.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();

    message.className = "form-message";
    message.textContent = "";

    if (
        currentMode === "register" &&
        passwordInput.value !== confirmInput.value
    ) {
        message.textContent = "Konfirmasi kata sandi tidak cocok.";
        message.classList.add("error");
        confirmInput.focus();
        return;
    }

    // Backend belum dihubungkan.
    message.textContent = currentMode === "login"
        ? "Tampilan login berhasil digunakan. Backend belum terhubung."
        : "Formulir pendaftaran berhasil divalidasi. Backend belum terhubung.";

    message.classList.add("success");
});

document
    .querySelector<HTMLButtonElement>("#forgot-password")!
    .addEventListener("click", () => {
        message.className = "form-message";
        message.textContent =
            "Fitur pemulihan kata sandi akan tersedia setelah backend dihubungkan.";
        message.classList.add("info");
    });
