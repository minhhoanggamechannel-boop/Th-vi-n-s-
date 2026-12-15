
/* ==========================================
   DIGITAL LIBRARY
   PDF + IMAGE + VIDEO + VIDEO THUMBNAILS
   SUPABASE AUTH + DATABASE + STORAGE
========================================== */

const SUPABASE_URL = "https://bcazjavxumgcowngqpwj.supabase.co";
const SUPABASE_KEY = "sb_publishable_zSt-hcqVwyVGmcmCp3BwOQ_Kim4KzsB";

const BUCKET_NAME = "library-pdfs";

const MAX_PDF_SIZE = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_VIDEO_SIZE = 45 * 1024 * 1024;
const MAX_THUMB_SIZE = 5 * 1024 * 1024;

const db = window.supabase?.createClient
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

let documents = [];
let currentFilter = "all";
let currentType = "pdf";
let currentSearch = "";

let currentUser = null;
let currentProfile = null;
let isAdmin = false;

const bookGrid = document.getElementById("bookGrid");
const emptyState = document.getElementById("emptyState");
const documentCount = document.getElementById("documentCount");

const uploadForm = document.getElementById("uploadForm");
const documentName = document.getElementById("documentName");
const documentAuthor = document.getElementById("documentAuthor");
const documentCategory = document.getElementById("documentCategory");
const documentFile = document.getElementById("documentFile");

const uploadButton = document.getElementById("uploadButton");
const formMessage = document.getElementById("formMessage");
const fileNote = document.getElementById("fileNote");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const modalText = document.getElementById("modalText");
const closeModal = document.getElementById("closeModal");
const confirmBtn = document.getElementById("confirmBtn");

const navbar = document.getElementById("navbar");
const menuBtn = document.getElementById("menuBtn");

const categories = {
    math: { name: "Toán học", color: "cover-blue", symbol: "∑" },
    literature: { name: "Ngữ văn", color: "cover-cream", symbol: "文" },
    english: { name: "Tiếng Anh", color: "cover-green", symbol: "Aa" },
    science: { name: "Khoa học", color: "cover-purple", symbol: "⚛" }
};

let mediaType = null;
let mediaFile = null;
let thumbnailFile = null;
let mediaFileNote = null;
let thumbnailNote = null;
let mediaFields = null;
let typeSelect = null;
let viewer = null;

/* ==========================================
   MESSAGE
========================================== */

function showMessage(title, message) {
    if (!modal) {
        alert(title + "\n" + message);
        return;
    }

    modalTitle.textContent = title;
    modalText.textContent = message;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
}

function hideModal() {
    modal?.classList.remove("show");
    modal?.setAttribute("aria-hidden", "true");
}

closeModal?.addEventListener("click", hideModal);
confirmBtn?.addEventListener("click", hideModal);

modal?.addEventListener("click", event => {
    if (event.target === modal) hideModal();
});

/* ==========================================
   SAFE TEXT
========================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getPublicURL(path) {
    if (!path) return "";

    const { data } = db.storage
        .from(BUCKET_NAME)
        .getPublicUrl(path);

    return data?.publicUrl || "";
}

/* ==========================================
   VIEWERS
========================================== */

function createViewers() {
    if (document.getElementById("mediaViewer")) return;

    const style = document.createElement("style");

    style.textContent = `
        .dl-viewer {
            position: fixed;
            inset: 0;
            z-index: 99999;
            background: rgba(8, 15, 30, .96);
            display: none;
            flex-direction: column;
            color: white;
        }

        .dl-viewer.show {
            display: flex;
        }

        .dl-viewer-header {
            min-height: 60px;
            padding: 12px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 15px;
            border-bottom: 1px solid #ffffff25;
        }

        .dl-viewer-header strong {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .dl-viewer-close {
            border: 0;
            border-radius: 9px;
            padding: 9px 15px;
            cursor: pointer;
            background: white;
            color: #14233d;
            font-size: 16px;
        }

        .dl-viewer-content {
            flex: 1;
            min-height: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 15px;
        }

        .dl-viewer-content iframe {
            width: 100%;
            height: 100%;
            border: 0;
            background: white;
            border-radius: 8px;
        }

        .dl-viewer-content img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        }

        .dl-viewer-content video {
            max-width: 100%;
            max-height: 100%;
            width: 100%;
            background: black;
        }

        .media-upload-fields {
            display: grid;
            gap: 15px;
            margin: 15px 0;
            padding: 18px;
            border: 1px solid #dce5f0;
            border-radius: 12px;
            background: #f8faff;
        }

        .media-upload-fields[hidden] {
            display: none !important;
        }

        .media-upload-fields label {
            display: block;
            margin-bottom: 7px;
            font-weight: 600;
        }

        .media-upload-fields input,
        .media-upload-fields select {
            width: 100%;
            box-sizing: border-box;
        }

        .media-note {
            display: block;
            margin-top: 6px;
            color: #64748b;
            font-size: 12px;
        }

        .media-type-filters {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin: 12px 0 20px;
        }

        .media-type-filters button {
            padding: 9px 15px;
            border: 1px solid #dce5f0;
            border-radius: 30px;
            background: white;
            color: #263b59;
            cursor: pointer;
        }

        .media-type-filters button.active {
            background: #173d72;
            border-color: #173d72;
            color: white;
        }

        .media-card-cover {
            width: 100%;
            aspect-ratio: 16 / 10;
            overflow: hidden;
            background: #e8edf5;
            position: relative;
        }

        .media-card-cover img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }

        .media-card-cover .media-placeholder {
            height: 100%;
            display: grid;
            place-items: center;
            font-size: 54px;
            color: #173d72;
        }

        .media-card-cover .media-play {
            position: absolute;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            width: 48px;
            height: 48px;
            display: grid;
            place-items: center;
            border-radius: 50%;
            background: #0009;
            color: white;
            font-size: 21px;
        }

        .media-card-cover .media-label {
            position: absolute;
            left: 10px;
            bottom: 10px;
            padding: 5px 9px;
            border-radius: 6px;
            background: #102b4e;
            color: white;
            font-size: 11px;
        }

        .media-card-cover button {
            position: absolute;
            inset: 0;
            width: 100%;
            border: 0;
            background: transparent;
            cursor: pointer;
        }

        .media-card-cover button:focus-visible {
            outline: 3px solid #4f8cff;
            outline-offset: -3px;
        }

        @media (max-width: 600px) {
            .dl-viewer-header {
                padding: 10px;
            }

            .dl-viewer-content {
                padding: 5px;
            }
        }
    `;

    document.head.appendChild(style);

    viewer = document.createElement("div");
    viewer.id = "mediaViewer";
    viewer.className = "dl-viewer";

    viewer.innerHTML = `
        <div class="dl-viewer-header">
            <strong id="viewerTitle">THƯ VIỆN SỐ</strong>
            <button class="dl-viewer-close" id="viewerClose">
                Đóng ✕
            </button>
        </div>
        <div class="dl-viewer-content" id="viewerContent"></div>
    `;

    document.body.appendChild(viewer);

    document.getElementById("viewerClose")
        .addEventListener("click", closeViewer);

    viewer.addEventListener("click", event => {
        if (event.target === viewer) closeViewer();
    });
}

function openViewer(title, type, url) {
    if (!url) {
        showMessage("Không thể mở tệp", "Không lấy được đường dẫn tài liệu.");
        return;
    }

    createViewers();

    const content = document.getElementById("viewerContent");
    document.getElementById("viewerTitle").textContent = title;

    content.innerHTML = "";

    if (type === "pdf") {
        const frame = document.createElement("iframe");
        frame.src = url + "#toolbar=1&navpanes=0&view=FitH";
        frame.title = title;
        content.appendChild(frame);

    } else if (type === "image") {
        const image = document.createElement("img");
        image.src = url;
        image.alt = title;
        content.appendChild(image);

    } else if (type === "video") {
        const video = document.createElement("video");
        video.src = url;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        content.appendChild(video);
    }

    viewer.classList.add("show");
    document.body.style.overflow = "hidden";
}

function closeViewer() {
    if (!viewer) return;

    const content = document.getElementById("viewerContent");

    content.querySelectorAll("video, iframe, img").forEach(element => {
        if (element.tagName === "VIDEO" || element.tagName === "IFRAME") {
            element.src = "about:blank";
        }
    });

    content.innerHTML = "";
    viewer.classList.remove("show");
    document.body.style.overflow = "";
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeViewer();
        hideModal();
    }
});

/* ==========================================
   AUTHENTICATION
========================================== */

function createAuthInterface() {
    const panel = document.getElementById("authPanel");
    if (!panel) return;

    if (!document.getElementById("authPanelStyles")) {
        const style = document.createElement("style");
        style.id = "authPanelStyles";
        style.textContent = `
            #authPanel {
                max-width: 1100px;
                margin: 24px auto;
                padding: 24px;
                border: 1px solid #dce5f0;
                border-radius: 16px;
                background: #fff;
                color: #172b4d;
                font-family: inherit;
            }
            #authPanel input {
                width: 100%; padding: 12px; margin: 7px 0;
                border: 1px solid #d5deea; border-radius: 8px; box-sizing: border-box;
            }
            #authPanel button, #adminPanel button {
                padding: 10px 15px; margin: 5px 5px 5px 0;
                border: 0; border-radius: 8px; cursor: pointer;
                background: #173d72; color: #fff;
            }
            #authPanel button:disabled, #adminPanel button:disabled { opacity: .5; cursor: not-allowed; }
            #authStatus { margin: 12px 0; color: #53657c; }
            #adminPanel { margin-top: 18px; padding-top: 15px; border-top: 1px solid #e3eaf2; }
            .admin-member { padding: 12px; margin: 8px 0; border: 1px solid #e3eaf2; border-radius: 8px; }
            #authPanel .auth-secondary { background: #eaf0f8; color: #173d72; }
            #authPanel [hidden] { display: none !important; }
        `;
        document.head.appendChild(style);
    }

    const loginButton = document.getElementById("loginButton");
    const registerButton = document.getElementById("registerButton");
    const logoutButton = document.getElementById("logoutButton");

    if (loginButton && !loginButton.dataset.bound) {
        loginButton.addEventListener("click", login);
        loginButton.dataset.bound = "true";
    }
    if (registerButton && !registerButton.dataset.bound) {
        registerButton.addEventListener("click", register);
        registerButton.dataset.bound = "true";
    }
    if (logoutButton && !logoutButton.dataset.bound) {
        logoutButton.addEventListener("click", logout);
        logoutButton.dataset.bound = "true";
    }
}

async function login() {
    const email = document.getElementById("authEmail").value.trim().toLowerCase();
    const password = document.getElementById("authPassword").value;

    if (!email || !password) {
        showMessage("Thiếu thông tin", "Nhập email và mật khẩu.");
        return;
    }

    const { error } = await db.auth.signInWithPassword({ email, password });

    if (error) {
        showMessage("Đăng nhập thất bại", error.message);
        return;
    }

    showMessage("Thành công", "Đăng nhập thành công!");
}

async function register() {
    const email = document.getElementById("authEmail").value.trim().toLowerCase();
    const password = document.getElementById("authPassword").value;

    if (!email || !password) {
        showMessage("Thiếu thông tin", "Nhập email và mật khẩu.");
        return;
    }

    if (!email.endsWith("@gmail.com")) {
        showMessage("Email không hợp lệ", "Hiện chỉ chấp nhận Gmail.");
        return;
    }

    if (password.length < 8) {
        showMessage("Mật khẩu chưa đủ mạnh", "Mật khẩu cần ít nhất 8 ký tự.");
        return;
    }

    const { data, error } = await db.auth.signUp({ email, password });

    if (error) {
        showMessage("Đăng ký thất bại", error.message);
        return;
    }

    showMessage(
        "Đăng ký thành công",
        data.session
            ? "Tài khoản của em đang chờ quản trị viên duyệt."
            : "Hãy xác nhận email. Sau đó tài khoản sẽ chờ quản trị viên duyệt."
    );
}

async function logout() {
    const { error } = await db.auth.signOut();

    if (error) {
        showMessage("Lỗi", error.message);
        return;
    }

    showMessage("Đã đăng xuất", "Em đã đăng xuất khỏi thư viện.");
}

async function loadProfile() {
    if (!currentUser) {
        currentProfile = null;
        isAdmin = false;
        return;
    }

    const { data, error } = await db
        .from("profiles")
        .select("id, email, role, status")
        .eq("id", currentUser.id)
        .single();

    if (error) {
        console.error("Profile error:", error);
        currentProfile = null;
        isAdmin = false;
        return;
    }

    currentProfile = data;
    isAdmin = data.role === "admin" && data.status === "approved";
}

function updateAuthInterface() {
    const authStatus = document.getElementById("authStatus");
    const authForm = document.getElementById("authForm");
    const logoutButton = document.getElementById("logoutButton");
    const adminPanel = document.getElementById("adminPanel");

    if (!currentUser) {
        if (authStatus) {
            authStatus.textContent =
                "Khách có thể xem tài liệu. Đăng nhập hoặc đăng ký để trở thành thành viên.";
        }
        if (authForm) authForm.hidden = false;
        if (logoutButton) logoutButton.hidden = true;
        if (adminPanel) adminPanel.hidden = true;
    } else {
        if (authForm) authForm.hidden = true;
        if (logoutButton) logoutButton.hidden = false;

        if (!currentProfile) {
            if (authStatus) {
                authStatus.textContent =
                    "Đã đăng nhập nhưng chưa tải được hồ sơ. Vui lòng tải lại trang hoặc liên hệ quản trị viên.";
            }
            if (adminPanel) adminPanel.hidden = true;
        } else {
            const roleName = isAdmin ? "QUẢN TRỊ VIÊN" : "THÀNH VIÊN";
            const statusText = {
                pending: "Đang chờ quản trị viên duyệt",
                approved: "Đã được duyệt – có thể đăng tài liệu",
                rejected: "Đăng ký bị từ chối"
            };

            if (authStatus) {
                authStatus.textContent =
                    `${currentUser.email} · ${roleName} · ${statusText[currentProfile.status] || "Chưa xác định trạng thái"}`;
            }
            if (adminPanel) adminPanel.hidden = !isAdmin;
        }
    }

    // Mọi thành viên đã duyệt đều được đăng; admin có thêm quyền quản trị.
    updateUploadPermission();
}

function updateUploadPermission() {
    // Không giới hạn quyền đăng theo role: member đã approved cũng được đăng.
    // Admin được đăng vì profile admin cũng có status = approved.
    const allowed = Boolean(currentUser && currentProfile) &&
        currentProfile.status === "approved";

    if (uploadButton) {
        uploadButton.disabled = !allowed;

        uploadButton.textContent = !currentUser
            ? "Đăng nhập để đăng tài liệu"
            : !allowed
                ? "Chờ quản trị viên duyệt"
                : "+ Thêm vào thư viện";
    }

    if (formMessage) {
        formMessage.textContent = !currentUser
            ? "Em cần đăng nhập để đăng tài liệu."
            : !allowed
                ? "Tài khoản cần được quản trị viên duyệt trước khi đăng."
                : "";
    }

    [
        documentName,
        documentAuthor,
        documentCategory,
        documentFile,
        typeSelect,
        mediaFile,
        thumbnailFile
    ].forEach(input => {
        if (input) input.disabled = !allowed;
    });
}

/* ==========================================
   ADMIN MEMBER APPROVAL
========================================== */

async function loadPendingMembers() {
    if (!isAdmin) return;

    const container = document.getElementById("pendingMembers");
    container.textContent = "Đang tải danh sách...";

    const { data, error } = await db
        .from("profiles")
        .select("id, email, created_at")
        .eq("status", "pending")
        .eq("role", "member")
        .order("created_at", { ascending: true });

    if (error) {
        container.textContent = "Không tải được danh sách.";
        console.error(error);
        return;
    }

    if (!data.length) {
        container.textContent = "Không có thành viên chờ duyệt.";
        return;
    }

    container.innerHTML = "";

    data.forEach(member => {
        const item = document.createElement("div");
        item.className = "admin-member";

        item.innerHTML = `
            <strong>${escapeHTML(member.email)}</strong>
            <div>
                <button data-action="approve">Duyệt</button>
                <button data-action="reject" class="auth-secondary">Từ chối</button>
            </div>
        `;

        item.querySelector('[data-action="approve"]')
            .addEventListener("click", () => reviewMember(member.id, "approved"));

        item.querySelector('[data-action="reject"]')
            .addEventListener("click", () => reviewMember(member.id, "rejected"));

        container.appendChild(item);
    });
}

async function reviewMember(userId, status) {
    if (!isAdmin) return;

    const { error } = await db.rpc("review_member", {
        target_user: userId,
        new_status: status
    });

    if (error) {
        showMessage("Không thể cập nhật", error.message);
        return;
    }

    showMessage(
        "Đã cập nhật",
        status === "approved"
            ? "Thành viên đã được duyệt."
            : "Đã từ chối tài khoản."
    );

    await loadPendingMembers();
}

/* ==========================================
   CREATE UPLOAD INTERFACE
========================================== */

function createMediaUploadFields() {
    if (document.getElementById("mediaUploadFields")) return;

    const fileGroup = documentFile?.closest(".form-group");

    if (!fileGroup || !uploadForm) {
        console.error("Không tìm thấy khu vực chọn file trong uploadForm.");
        return;
    }

    documentFile.required = false;

    const fileLabel = fileGroup.querySelector("label");
    if (fileLabel) fileLabel.textContent = "Chọn tệp PDF *";

    mediaFields = document.createElement("div");
    mediaFields.id = "mediaUploadFields";
    mediaFields.className = "media-upload-fields";
    mediaFields.hidden = true;

    mediaFields.innerHTML = `
        <div>
            <label for="mediaFile">Chọn ảnh hoặc video *</label>
            <input id="mediaFile" type="file" accept="image/jpeg,image/png,image/webp,video/mp4">
            <small class="media-note" id="mediaFileNote">
                Ảnh: JPG, PNG, WEBP tối đa 8 MB. Video: MP4 tối đa 45 MB.
            </small>
        </div>

        <div id="thumbnailGroup" hidden>
            <label for="thumbnailFile">Ảnh bìa video *</label>
            <input id="thumbnailFile" type="file" accept="image/jpeg,image/png,image/webp">
            <small class="media-note" id="thumbnailNote">
                Chọn ảnh JPG, PNG hoặc WEBP, tối đa 5 MB.
            </small>
        </div>
    `;

    const typeGroup = document.createElement("div");
    typeGroup.className = "form-group";
    typeGroup.hidden = true; // Loại tải lên được đồng bộ theo tab thư viện.
    typeGroup.innerHTML = `
        <label for="uploadType">Loại tài liệu *</label>
        <select id="uploadType" required>
            <option value="pdf">Tài liệu PDF</option>
            <option value="image">Hình ảnh</option>
            <option value="video">Video</option>
        </select>
    `;

    fileGroup.insertAdjacentElement("beforebegin", typeGroup);
    fileGroup.insertAdjacentElement("afterend", mediaFields);

    typeSelect = document.getElementById("uploadType");
    mediaFile = document.getElementById("mediaFile");
    thumbnailFile = document.getElementById("thumbnailFile");
    mediaFileNote = document.getElementById("mediaFileNote");
    thumbnailNote = document.getElementById("thumbnailNote");

    typeSelect.addEventListener("change", updateUploadFields);
    mediaFile.addEventListener("change", updateFileNotes);
    thumbnailFile.addEventListener("change", updateFileNotes);

    updateUploadFields();
}

function updateUploadFields() {
    const type = typeSelect.value;
    const fileGroup = documentFile.closest(".form-group");
    const fileLabel = fileGroup?.querySelector("label");

    mediaFields.hidden = type === "pdf";
    fileGroup.hidden = type !== "pdf";

    documentFile.required = false;
    mediaFile.required = type !== "pdf";
    thumbnailFile.required = type === "video";

    document.getElementById("thumbnailGroup").hidden = type !== "video";

    if (fileLabel) fileLabel.textContent = "Chọn tài liệu PDF *";

    if (type === "pdf") {
        documentFile.accept = ".pdf,application/pdf";
    }
}

function updateFileNotes() {
    const file = mediaFile.files[0];
    const thumb = thumbnailFile.files[0];

    if (file) {
        mediaFileNote.textContent =
            `${file.name} · ${(file.size / 1048576).toFixed(2)} MB`;
    }

    if (thumb) {
        thumbnailNote.textContent =
            `${thumb.name} · ${(thumb.size / 1048576).toFixed(2)} MB`;
    }
}

/* ==========================================
   TYPE FILTERS
========================================== */

function createTypeFilters() {
    const tabs = document.querySelectorAll(".library-tab");
    if (!tabs.length) return;

    const viewInfo = {
        documents: {
            type: "pdf",
            title: "Kho tài liệu",
            description: "Tài liệu PDF phục vụ học tập và nghiên cứu."
        },
        images: {
            type: "image",
            title: "Thư viện hình ảnh",
            description: "Hình ảnh và tư liệu trực quan phục vụ học tập."
        },
        videos: {
            type: "video",
            title: "Thư viện video",
            description: "Video bài giảng, bài thuyết trình và tư liệu học tập."
        }
    };

    tabs.forEach(tab => {
        if (tab.dataset.bound) return;
        tab.dataset.bound = "true";

        tab.addEventListener("click", () => {
            const view = viewInfo[tab.dataset.view];
            if (!view) return;

            currentType = view.type;
            if (typeSelect) {
                typeSelect.value = view.type;
                updateUploadFields();
            }
            tabs.forEach(item => {
                const active = item === tab;
                item.classList.toggle("active", active);
                item.setAttribute("aria-selected", String(active));
            });

            const title = document.getElementById("currentViewTitle");
            const description = document.getElementById("currentViewDescription");
            if (title) title.textContent = view.title;
            if (description) description.textContent = view.description;

            renderDocuments();
        });
    });
}

/* ==========================================
   LOAD DOCUMENTS
========================================== */

async function loadDocuments() {
    const { data, error } = await db
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Load documents error:", error);
        showMessage("Lỗi tải thư viện", error.message);
        return;
    }

    documents = data || [];
    renderDocuments();
}

/* ==========================================
   RENDER LIBRARY
========================================== */

function renderDocuments() {
    if (!bookGrid) return;

    bookGrid.innerHTML = "";

    const filteredDocuments = documents.filter(doc => {
        const category = categories[doc.subject];
        const type = doc.file_type || "pdf";

        const matchesCategory =
            currentFilter === "all" || doc.subject === currentFilter;

        const matchesType =
            currentType === "all" || type === currentType;

        const searchText = (
            (doc.title || "") + " " +
            (doc.author || "") + " " +
            (category?.name || doc.subject || "")
        ).toLowerCase();

        return matchesCategory && matchesType &&
            searchText.includes(currentSearch);
    });

    if (documentCount) {
        documentCount.textContent = documents.length;
    }

    filteredDocuments.forEach(doc => {
        const category = categories[doc.subject] || {
            name: doc.subject || "Khác",
            color: "cover-blue",
            symbol: "📘"
        };

        const type = doc.file_type || "pdf";

        const canDelete = currentUser &&
            (isAdmin || doc.owner_id === currentUser.id);

        const card = document.createElement("article");
        card.className = "book-card";

        let cover = "";

        if (type === "video" || type === "image") {
            const imagePath = type === "video"
                ? doc.thumbnail_path
                : doc.file_path;

            const imageURL = getPublicURL(imagePath);

            cover = `
                <div class="media-card-cover">
                    ${
                        imageURL
                            ? `<img src="${escapeHTML(imageURL)}" alt="${escapeHTML(doc.title)}" loading="lazy">`
                            : `<div class="media-placeholder">${type === "video" ? "▶" : "▧"}</div>`
                    }
                    ${type === "video" ? '<span class="media-play">▶</span>' : ""}
                    <span class="media-label">${type === "video" ? "VIDEO" : "HÌNH ẢNH"}</span>
                    <button type="button" data-action="view" aria-label="Mở nội dung"></button>
                </div>
            `;
        } else {
            cover = `
                <div class="book-cover ${category.color}">
                    <span>${escapeHTML(category.name.toUpperCase())}</span>
                    <div class="cover-symbol">${category.symbol}</div>
                    <h3>${escapeHTML(doc.title)}</h3>
                    <small>THƯ VIỆN SỐ · PDF</small>
                </div>
            `;
        }

        const typeName = {
            pdf: "TÀI LIỆU PDF",
            image: "HÌNH ẢNH",
            video: "VIDEO HỌC TẬP"
        }[type] || "TÀI LIỆU";

        card.innerHTML = `
            ${cover}

            <div class="book-info">
                <span class="book-type">${typeName}</span>

                <h3>${escapeHTML(doc.title)}</h3>

                <p>
                    Tác giả: ${escapeHTML(doc.author || "Chưa rõ")}<br>
                    Môn học: ${escapeHTML(category.name)}
                </p>

                <div class="card-actions">
                    <button class="view-btn" data-action="view">
                        ${type === "pdf" ? "Đọc tài liệu ↗" : type === "video" ? "Xem video ▶" : "Xem hình ảnh ↗"}
                    </button>

                    ${
                        canDelete
                            ? '<button class="delete-btn" data-action="delete">Xóa</button>'
                            : ""
                    }
                </div>
            </div>
        `;

        card.querySelectorAll('[data-action="view"]').forEach(button => {
            button.addEventListener("click", () => previewDocument(doc));
        });

        card.querySelector('[data-action="delete"]')
            ?.addEventListener("click", () => deleteDocument(doc));

        bookGrid.appendChild(card);
    });

    if (emptyState) {
        const emptyTitle = emptyState.querySelector("h3");
        const emptyDescription = emptyState.querySelector("p");
        const emptyCopy = {
            pdf: ["Chưa có tài liệu PDF", "Kho tài liệu hiện chưa có tệp PDF. Em có thể quay lại sau hoặc đóng góp tài liệu mới."],
            image: ["Chưa có hình ảnh", "Thư viện hiện chưa có hình ảnh. Em có thể quay lại sau hoặc đóng góp tư liệu mới."],
            video: ["Chưa có video", "Thư viện hiện chưa có video. Em có thể quay lại sau hoặc đóng góp video học tập mới."]
        }[currentType] || ["Chưa có nội dung", "Hiện chưa có tài nguyên phù hợp với lựa chọn của em."];

        if (emptyTitle) emptyTitle.textContent = emptyCopy[0];
        if (emptyDescription) emptyDescription.textContent = emptyCopy[1];
        emptyState.classList.toggle("show", filteredDocuments.length === 0);
    }
}

/* ==========================================
   PREVIEW
========================================== */

function previewDocument(doc) {
    const type = doc.file_type || "pdf";
    const url = getPublicURL(doc.file_path);

    openViewer(doc.title, type, url);
}

/* ==========================================
   DELETE DOCUMENT
========================================== */

async function deleteDocument(doc) {
    if (!currentUser || (!isAdmin && doc.owner_id !== currentUser.id)) {
        showMessage("Không có quyền", "Em chỉ có thể xóa tài liệu do mình đăng.");
        return;
    }

    if (!window.confirm(`Em có chắc chắn muốn xóa "${doc.title}" không?`)) {
        return;
    }

    const paths = [doc.file_path, doc.thumbnail_path].filter(Boolean);

    const { error: storageError } = await db.storage
        .from(BUCKET_NAME)
        .remove(paths);

    if (storageError) {
        showMessage("Không thể xóa tệp", storageError.message);
        return;
    }

    const { error: databaseError } = await db
        .from("documents")
        .delete()
        .eq("id", doc.id);

    if (databaseError) {
        showMessage("Không thể xóa dữ liệu", databaseError.message);
        return;
    }

    await loadDocuments();

    showMessage("Đã xóa", "Tài liệu và các tệp liên quan đã được xóa.");
}

/* ==========================================
   FILE VALIDATION
========================================== */

async function isPDF(file) {
    if (!file || file.size < 5) return false;
    return (await file.slice(0, 5).text()) === "%PDF-";
}

function isImage(file) {
    return file && [
        "image/jpeg",
        "image/png",
        "image/webp"
    ].includes(file.type);
}

function isVideo(file) {
    return file && file.type === "video/mp4";
}

function makeFilePath(file, folder) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    return `${currentUser.id}/${folder}/${crypto.randomUUID()}-${safeName}`;
}

async function uploadStorageFile(path, file) {
    const { error } = await db.storage
        .from(BUCKET_NAME)
        .upload(path, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) throw error;
}

/* ==========================================
   UPLOAD PDF / IMAGE / VIDEO
========================================== */

uploadForm?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile ||
        currentProfile.status !== "approved") {
        showMessage(
            "Chưa được phép đăng",
            "Em cần đăng nhập và được quản trị viên duyệt trước."
        );
        return;
    }

    const name = documentName.value.trim();
    const author = documentAuthor.value.trim();
    const category = documentCategory.value;
    const type = typeSelect.value;

    const file = type === "pdf"
        ? documentFile.files[0]
        : mediaFile.files[0];

    const thumbnail = type === "video"
        ? thumbnailFile.files[0]
        : null;

    if (!name || !author || !category || !file) {
        showMessage("Thiếu thông tin", "Hãy điền đầy đủ thông tin và chọn tệp.");
        return;
    }

    if (!categories[category]) {
        showMessage("Thông tin không hợp lệ", "Hãy chọn môn học hợp lệ.");
        return;
    }

    if (type === "video" && !thumbnail) {
        showMessage("Thiếu ảnh bìa", "Video bắt buộc phải có ảnh bìa.");
        return;
    }

    if (type === "pdf") {
        if (file.size > MAX_PDF_SIZE || !(await isPDF(file))) {
            showMessage("PDF không hợp lệ", "PDF phải đúng định dạng và không quá 20 MB.");
            return;
        }
    }

    if (type === "image") {
        if (!isImage(file) || file.size > MAX_IMAGE_SIZE) {
            showMessage("Ảnh không hợp lệ", "Chỉ nhận JPG, PNG, WEBP tối đa 8 MB.");
            return;
        }
    }

    if (type === "video") {
        if (!isVideo(file) || file.size > MAX_VIDEO_SIZE) {
            showMessage("Video không hợp lệ", "Chỉ nhận MP4 tối đa 45 MB.");
            return;
        }

        if (!isImage(thumbnail) || thumbnail.size > MAX_THUMB_SIZE) {
            showMessage("Ảnh bìa không hợp lệ", "Ảnh bìa phải là JPG, PNG hoặc WEBP, tối đa 5 MB.");
            return;
        }
    }

    uploadButton.disabled = true;
    uploadButton.textContent = "Đang tải lên...";

    let uploadedPaths = [];

    try {
        const filePath = makeFilePath(file, type);

        await uploadStorageFile(filePath, file);
        uploadedPaths.push(filePath);

        let thumbnailPath = null;

        if (thumbnail) {
            thumbnailPath = makeFilePath(thumbnail, "thumbnails");
            await uploadStorageFile(thumbnailPath, thumbnail);
            uploadedPaths.push(thumbnailPath);
        }

        const { error: insertError } = await db
            .from("documents")
            .insert({
                title: name,
                author: author,
                subject: category,
                description: "",
                file_path: filePath,
                file_type: type,
                thumbnail_path: thumbnailPath,
                owner_id: currentUser.id
            });

        if (insertError) throw insertError;

        uploadForm.reset();
        updateUploadFields();

        if (fileNote) {
            fileNote.textContent = "Chỉ chấp nhận PDF, tối đa 20 MB.";
        }

        if (mediaFileNote) {
            mediaFileNote.textContent =
                "Ảnh: JPG, PNG, WEBP tối đa 8 MB. Video: MP4 tối đa 45 MB.";
        }

        if (thumbnailNote) {
            thumbnailNote.textContent =
                "Chọn ảnh JPG, PNG hoặc WEBP, tối đa 5 MB.";
        }

        await loadDocuments();

        showMessage(
            "Đăng thành công!",
            type === "video"
                ? "Video và ảnh bìa đã được lưu vào thư viện."
                : type === "image"
                    ? "Hình ảnh đã được lưu vào thư viện."
                    : "Tài liệu PDF đã được lưu vào thư viện."
        );

        document.getElementById("library")?.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        console.error("Upload error:", error);

        if (uploadedPaths.length) {
            await db.storage.from(BUCKET_NAME).remove(uploadedPaths);
        }

        showMessage(
            "Không thể tải tài liệu",
            error.message || "Đã xảy ra lỗi khi tải tệp."
        );

    } finally {
        updateUploadPermission();
    }
});

/* ==========================================
   SEARCH
========================================== */

function performSearch() {
    currentSearch = searchInput.value.trim().toLowerCase();
    renderDocuments();

    document.getElementById("library")?.scrollIntoView({
        behavior: "smooth"
    });
}

searchBtn?.addEventListener("click", performSearch);

searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") performSearch();
});

searchInput?.addEventListener("input", () => {
    currentSearch = searchInput.value.trim().toLowerCase();
    renderDocuments();
});

/* ==========================================
   SUBJECT FILTERS
========================================== */

document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".filter").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");
        currentFilter = button.dataset.filter;

        renderDocuments();
    });
});

/* ==========================================
   SUBJECT SHORTCUTS
========================================== */

document.querySelectorAll(".subject-card").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.jump;
        currentSearch = "";

        if (searchInput) searchInput.value = "";

        document.querySelectorAll(".filter").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.filter === currentFilter
            );
        });

        renderDocuments();

        document.getElementById("library")?.scrollIntoView({
            behavior: "smooth"
        });
    });
});

/* ==========================================
   MOBILE MENU
========================================== */

menuBtn?.addEventListener("click", () => {
    navbar?.classList.toggle("open");
});

navbar?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navbar.classList.remove("open");
    });
});

/* ==========================================
   REFRESH APP
========================================== */

async function refreshApp(session) {
    currentUser = session?.user || null;

    await loadProfile();

    updateAuthInterface();

    await loadDocuments();

    if (isAdmin) {
        await loadPendingMembers();
    }
}

/* ==========================================
   START WEBSITE
========================================== */

async function startWebsite() {
    if (!window.supabase || !db) {
        showMessage(
            "Thiếu thư viện Supabase",
            "Hãy kiểm tra hai thẻ script trong index.html."
        );
        return;
    }

    if (!bookGrid || !uploadForm) {
        console.error("Không tìm thấy thành phần HTML cần thiết.");
        return;
    }

    createAuthInterface();
    createViewers();
    createMediaUploadFields();
    createTypeFilters();

    const { data, error } = await db.auth.getSession();

    if (error) console.error(error);

    await refreshApp(data?.session);

    db.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => refreshApp(session), 0);
    });

    console.log("THƯ VIỆN SỐ: Đã khởi tạo thư viện.");
}

startWebsite();
