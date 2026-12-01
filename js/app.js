(() => {
  "use strict";

  const ICONS = {
    windows: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 5.45 10.94 4.3v7.1H3V5.45Zm0 13.1 7.94 1.15v-7.05H3v5.9Zm8.92 1.29L21 21V12.65h-9.08v7.19Zm0-15.68v7.24H21V3l-9.08 1.16Z"/></svg>`,
    linux: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
    android: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M17.6 9.48 19.44 6.3a.5.5 0 1 0-.86-.5l-1.88 3.24a10.67 10.67 0 0 0-9.4 0L5.42 5.8a.5.5 0 1 0-.86.5L6.4 9.48A9.19 9.19 0 0 0 2 17h20a9.19 9.19 0 0 0-4.4-7.52ZM8.5 14a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm7 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>`,
    web: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/></svg>`,
    download: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
    external: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h7v7m0-7L10 14"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>`,
    copy: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    check: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
  };

  const state = {
    catalog: null,
    activePlatformId: "windows",
    linuxFormatId: "linux-appimage",
    previewFeedbackVisible: false
  };

  const tablistEl = document.getElementById("platform-tablist");
  const panelEl = document.getElementById("platform-panel");
  const announcerEl = document.getElementById("sr-announcer");

  function announce(message) {
    if (!announcerEl) return;
    announcerEl.textContent = "";
    window.setTimeout(() => {
      announcerEl.textContent = message;
    }, 20);
  }

  function detectInitialPlatform(validIds) {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryPlatform = (params.get("platform") || params.get("tab") || "").toLowerCase();
      if (validIds.includes(queryPlatform)) {
        return queryPlatform;
      }

      const hashId = window.location.hash.replace("#", "").toLowerCase();
      if (validIds.includes(hashId)) {
        return hashId;
      }
    } catch {
      // Ignore query/hash parsing issues
    }

    const ua = (navigator.userAgent || "").toLowerCase();
    const uaPlatform = (navigator.userAgentData && navigator.userAgentData.platform
      ? navigator.userAgentData.platform
      : navigator.platform || ""
    ).toLowerCase();

    if (ua.includes("android") && validIds.includes("android")) {
      return "android";
    }
    if ((uaPlatform.includes("linux") || (ua.includes("linux") && !ua.includes("android"))) && validIds.includes("linux")) {
      return "linux";
    }
    if ((uaPlatform.includes("win") || ua.includes("windows")) && validIds.includes("windows")) {
      return "windows";
    }
    return "windows";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function setSvg(container, svgMarkup) {
    container.innerHTML = svgMarkup;
  }

  function renderTabs() {
    const order = state.catalog.platformsOrder;
    tablistEl.textContent = "";

    order.forEach((platformId) => {
      const platform = state.catalog.platforms[platformId];
      if (!platform) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "platform-tab";
      btn.id = `tab-${platformId}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", platformId === state.activePlatformId ? "true" : "false");
      btn.setAttribute("aria-controls", "platform-panel");
      btn.tabIndex = platformId === state.activePlatformId ? 0 : -1;

      const iconWrap = document.createElement("span");
      iconWrap.className = "tab-icon";
      iconWrap.setAttribute("aria-hidden", "true");
      setSvg(iconWrap, ICONS[platformId] || ICONS.web);

      const labelSpan = el("span", null, platform.tabLabel);
      btn.appendChild(iconWrap);
      btn.appendChild(labelSpan);

      btn.addEventListener("click", () => selectPlatform(platformId));
      btn.addEventListener("keydown", (event) => handleTabKeydown(event, platformId));

      tablistEl.appendChild(btn);
    });
  }

  function handleTabKeydown(event, currentId) {
    const order = state.catalog.platformsOrder;
    const idx = order.indexOf(currentId);
    if (idx === -1) return;

    let nextIdx = null;
    if (event.key === "ArrowRight") {
      nextIdx = (idx + 1) % order.length;
    } else if (event.key === "ArrowLeft") {
      nextIdx = (idx - 1 + order.length) % order.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = order.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      const targetId = order[nextIdx];
      selectPlatform(targetId);
      const targetBtn = document.getElementById(`tab-${targetId}`);
      if (targetBtn) targetBtn.focus();
    }
  }

  function selectPlatform(platformId) {
    if (!state.catalog.platforms[platformId]) return;
    state.activePlatformId = platformId;
    state.previewFeedbackVisible = false;
    renderTabs();
    renderPanel();
  }

  function getActivePackage(platform) {
    if (platform.id === "linux") {
      return (
        platform.packages.find((pkg) => pkg.id === state.linuxFormatId) || platform.packages[0]
      );
    }
    return platform.packages[0];
  }

  function resolveCommandText(template, pkg) {
    const hasLiveUrl =
      pkg.releaseStatus === "live" &&
      typeof pkg.downloadUrl === "string" &&
      pkg.downloadUrl.startsWith("https://");
    const targetUrl = hasLiveUrl ? pkg.downloadUrl : pkg.urlPlaceholder;
    return template.replaceAll("{{URL_OR_PLACEHOLDER}}", targetUrl);
  }

  async function copyCommandText(text, buttonEl, labelEl) {
    let success = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        success = true;
      } catch {
        success = false;
      }
    }

    if (!success) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-1000px";
      textarea.style.left = "-1000px";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        success = document.execCommand("copy");
      } catch {
        success = false;
      }
      document.body.removeChild(textarea);
    }

    if (success) {
      buttonEl.classList.add("is-copied");
      const iconBox = buttonEl.querySelector(".copy-btn-icon");
      if (iconBox) setSvg(iconBox, ICONS.check);
      labelEl.textContent = "Đã sao chép";
      announce("Đã sao chép câu lệnh");

      if (buttonEl._resetTimer) window.clearTimeout(buttonEl._resetTimer);
      buttonEl._resetTimer = window.setTimeout(() => {
        buttonEl.classList.remove("is-copied");
        if (iconBox) setSvg(iconBox, ICONS.copy);
        labelEl.textContent = "Sao chép";
      }, 2200);
    } else {
      announce("Không thể tự động sao chép, vui lòng chọn văn bản để sao chép thủ công.");
    }
  }

  function renderPanel() {
    const platform = state.catalog.platforms[state.activePlatformId];
    const pkg = getActivePackage(platform);

    panelEl.setAttribute("aria-labelledby", `tab-${platform.id}`);
    panelEl.textContent = "";

    // 1. Header: Title + Version/Status + Description
    const header = el("div", "panel-header");
    const titleRow = el("div", "title-row");
    const heading = el("h2", "platform-title", platform.title);
    titleRow.appendChild(heading);

    if (platform.version) {
      const verBadge = el("span", "badge badge-version", `v${platform.version}`);
      titleRow.appendChild(verBadge);
    }

    if (platform.statusLabel) {
      const statusClass =
        platform.versionBadgeType === "trial"
          ? "badge badge-trial"
          : platform.versionBadgeType === "online"
            ? "badge badge-version"
            : "badge badge-neutral";
      titleRow.appendChild(el("span", statusClass, platform.statusLabel));
    }

    header.appendChild(titleRow);
    header.appendChild(el("p", "platform-description", platform.description));
    panelEl.appendChild(header);

    // 2. Linux Format Selector (AppImage / TAR.GZ)
    if (platform.id === "linux") {
      const formatWrap = el("div", "format-switcher-wrap");
      formatWrap.appendChild(el("span", "format-switcher-label", "Định dạng gói Linux x86-64"));
      const switcher = el("div", "format-switcher");
      switcher.setAttribute("role", "group");
      switcher.setAttribute("aria-label", "Chọn định dạng gói Linux");

      platform.packages.forEach((opt) => {
        const isActive = opt.id === pkg.id;
        const fmtBtn = el("button", "format-btn", opt.label);
        fmtBtn.type = "button";
        fmtBtn.id = `format-${opt.id}`;
        fmtBtn.setAttribute("aria-pressed", isActive ? "true" : "false");
        fmtBtn.addEventListener("click", () => {
          state.linuxFormatId = opt.id;
          state.previewFeedbackVisible = false;
          renderPanel();
        });
        switcher.appendChild(fmtBtn);
      });

      formatWrap.appendChild(switcher);
      panelEl.appendChild(formatWrap);
    }

    // 3. Download Box: Size/Arch/Filename + CTA Button
    const downloadBox = el("div", "download-box");
    const downloadTop = el("div", "download-box-top");

    const metaList = el("ul", "package-meta-list");

    const addMeta = (label, value, isMono = false) => {
      if (!value) return;
      const li = el("li", "meta-item");
      li.appendChild(el("span", "meta-label", label));
      li.appendChild(el("span", isMono ? "meta-value is-mono" : "meta-value", value));
      metaList.appendChild(li);
    };

    if (platform.id === "web") {
      addMeta("Nền tảng", pkg.filename);
      addMeta("Yêu cầu trình duyệt", pkg.architecture);
    } else {
      addMeta("Tệp phát hành", pkg.filename, true);
      addMeta("Dung lượng", `${pkg.sizeMiB} (${pkg.sizeBytes.toLocaleString("en-US")} bytes)`);
      addMeta("Kiến trúc", pkg.architecture);
      if (pkg.packageId) {
        addMeta("Package ID", pkg.packageId, true);
      }
    }

    downloadTop.appendChild(metaList);

    const ctaGroup = el("div", "cta-group");
    const btnText =
      platform.id === "linux"
        ? `Tải xuống ${pkg.id === "linux-targz" ? "TAR.GZ" : "AppImage"}`
        : platform.ctaLabel;

    if (pkg.releaseStatus === "live" && pkg.downloadUrl) {
      const actionLink = el("a", "btn-primary");
      actionLink.id = "primary-cta";
      actionLink.href = pkg.downloadUrl;
      actionLink.target = "_blank";
      actionLink.rel = "noopener noreferrer";
      if (platform.id !== "web") {
        actionLink.setAttribute("download", pkg.filename);
      }
      const iconBox = el("span", "btn-icon");
      setSvg(iconBox, platform.id === "web" ? ICONS.external : ICONS.download);
      actionLink.appendChild(iconBox);
      actionLink.appendChild(el("span", null, btnText));
      ctaGroup.appendChild(actionLink);
      ctaGroup.appendChild(
        el(
          "span",
          "cta-subnote",
          platform.id === "web" ? pkg.downloadUrl : `GitHub Releases · ${pkg.filename}`
        )
      );
    } else {
      const dlBtn = el("button", "btn-primary");
      dlBtn.type = "button";
      dlBtn.id = "primary-cta";
      const iconBox = el("span", "btn-icon");
      setSvg(iconBox, ICONS.download);
      dlBtn.appendChild(iconBox);
      dlBtn.appendChild(el("span", null, btnText));

      dlBtn.addEventListener("click", () => {
        state.previewFeedbackVisible = true;
        renderPreviewFeedback(downloadBox);
        announce("Liên kết tải xuống hiện chưa khả dụng.");
      });

      ctaGroup.appendChild(dlBtn);
      ctaGroup.appendChild(el("span", "cta-subnote", "Trạng thái: Chưa phát hành"));
    }

    downloadTop.appendChild(ctaGroup);
    downloadBox.appendChild(downloadTop);
    if (state.previewFeedbackVisible) {
      renderPreviewFeedback(downloadBox);
    }
    panelEl.appendChild(downloadBox);

    // 4. Platform-Specific Notices (Android trial notice / Web Render Free notice)
    if (platform.trialNotice) {
      const notice = el("div", "notice-banner is-trial");
      notice.setAttribute("role", "note");
      notice.appendChild(el("h3", "notice-title", "Thông báo bản thử nghiệm"));
      notice.appendChild(el("p", "notice-body", platform.trialNotice));
      panelEl.appendChild(notice);
    }

    if (platform.performanceNotice) {
      const notice = el("div", "notice-banner");
      notice.setAttribute("role", "note");
      notice.appendChild(el("h3", "notice-title", platform.performanceNotice.title));
      notice.appendChild(el("p", "notice-body", platform.performanceNotice.body));
      if (platform.performanceNotice.suggestion) {
        notice.appendChild(el("p", "notice-suggestion", platform.performanceNotice.suggestion));
      }
      panelEl.appendChild(notice);
    }

    // 5. Device Requirements & Install Steps Grid
    const hasInstallSteps = Array.isArray(pkg.installSteps) && pkg.installSteps.length > 0;
    const grid = el("div", hasInstallSteps ? "details-grid" : "details-grid is-single");

    const reqCol = el("div", "details-col");
    reqCol.appendChild(el("h3", "section-heading", "Yêu cầu thiết bị"));
    const reqList = el("ul", "bullet-list");
    platform.requirements.forEach((item) => reqList.appendChild(el("li", null, item)));
    reqCol.appendChild(reqList);
    grid.appendChild(reqCol);

    if (hasInstallSteps) {
      const installCol = el("div", "details-col");
      installCol.appendChild(el("h3", "section-heading", "Hướng dẫn cài đặt"));
      const stepList = el("ol", "step-list");
      pkg.installSteps.forEach((step) => stepList.appendChild(el("li", null, step)));
      installCol.appendChild(stepList);

      if (Array.isArray(pkg.installNotes) && pkg.installNotes.length > 0) {
        const notesBox = el("div", "install-notes");
        notesBox.appendChild(el("p", "install-notes-title", "Ghi chú"));
        const notesUl = el("ul");
        pkg.installNotes.forEach((note) => notesUl.appendChild(el("li", null, note)));
        notesBox.appendChild(notesUl);
        installCol.appendChild(notesBox);
      }

      grid.appendChild(installCol);
    }

    panelEl.appendChild(grid);

    // 6. Command-line Download Section (ONLY Windows & Linux)
    if (pkg.commands && Array.isArray(pkg.commands.steps) && pkg.commands.steps.length > 0) {
      const cmdSec = el("div", "commands-section");
      cmdSec.id = "command-line-section";

      const cmdHeader = el("div", "commands-header");
      cmdHeader.appendChild(el("h3", "section-heading", pkg.commands.sectionTitle));
      cmdHeader.appendChild(el("span", "env-label", pkg.commands.environmentLabel));
      cmdSec.appendChild(cmdHeader);

      if (pkg.releaseStatus === "pending_release") {
        cmdSec.appendChild(
          el(
            "p",
            "commands-preview-note",
            "Ghi chú: Gói cài đặt hiện ở trạng thái chờ phát hành công khai (pending_release). Khi bạn đã có sẵn tệp ứng dụng trên máy, có thể sao chép trực tiếp các câu lệnh kiểm tra SHA-256, giải nén và khởi chạy bên dưới."
          )
        );
      }

      const stepsWrap = el("div", "command-steps");
      pkg.commands.steps.forEach((stepObj, idx) => {
        const stepWrap = el("div", "command-step");
        stepWrap.appendChild(el("p", "command-step-label", stepObj.label));

        const usesPlaceholder =
          pkg.releaseStatus !== "live" &&
          stepObj.commandTemplate.includes("{{URL_OR_PLACEHOLDER}}");

        if (usesPlaceholder) {
          const pendingBox = el(
            "div",
            "command-pending-box",
            `Liên kết tải trực tiếp cho ${pkg.filename} hiện đang chờ phát hành công khai. Cần có sẵn tệp ứng dụng trước khi thực hiện Bước 2–4 bên dưới.`
          );
          stepWrap.appendChild(pendingBox);
        } else {
          const resolvedCmd = resolveCommandText(stepObj.commandTemplate, pkg);
          const cmdBlock = el("div", "command-block");

          const pre = el("pre", "command-pre");
          const code = el("code", null, resolvedCmd);
          pre.appendChild(code);

          const copyBtn = el("button", "copy-btn");
          copyBtn.type = "button";
          copyBtn.id = `copy-cmd-${pkg.id}-${idx + 1}`;
          copyBtn.setAttribute("aria-label", `Sao chép câu lệnh: ${stepObj.label}`);

          const copyIcon = el("span", "copy-btn-icon");
          setSvg(copyIcon, ICONS.copy);
          const copyLabel = el("span", "copy-btn-label", "Sao chép");
          copyBtn.appendChild(copyIcon);
          copyBtn.appendChild(copyLabel);

          copyBtn.addEventListener("click", () => copyCommandText(resolvedCmd, copyBtn, copyLabel));

          cmdBlock.appendChild(pre);
          cmdBlock.appendChild(copyBtn);
          stepWrap.appendChild(cmdBlock);
        }

        if (stepObj.note) {
          stepWrap.appendChild(el("p", "command-step-note", stepObj.note));
        }

        stepsWrap.appendChild(stepWrap);
      });

      if (pkg.commands.fallbackNote) {
        stepsWrap.appendChild(el("p", "command-step-note", pkg.commands.fallbackNote));
      }

      cmdSec.appendChild(stepsWrap);
      panelEl.appendChild(cmdSec);
    }

    // 7. Limitations & Integrity Verification (SHA-256)
    const hasLimits = Array.isArray(platform.limitations) && platform.limitations.length > 0;
    const hasHash = Boolean(pkg.sha256);

    if (hasLimits || hasHash) {
      const extraSec = el("div", "extra-section");

      if (hasLimits) {
        const limDiv = el("div");
        limDiv.appendChild(el("h3", "section-heading", "Giới hạn và lưu ý"));
        const limList = el("ul", "bullet-list");
        platform.limitations.forEach((lim) => limList.appendChild(el("li", null, lim)));
        limDiv.appendChild(limList);
        extraSec.appendChild(limDiv);
      }

      if (hasHash) {
        const checkCard = el("div", "checksum-card");
        checkCard.appendChild(el("h3", "section-heading", "Kiểm tra toàn vẹn (SHA-256)"));
        const gridHash = el("div", "checksum-grid");
        const row = el("div", "checksum-row");
        row.appendChild(el("span", "checksum-filename", `${pkg.filename} · ${pkg.sizeMiB}`));
        row.appendChild(el("code", "checksum-hash", pkg.sha256));
        gridHash.appendChild(row);
        checkCard.appendChild(gridHash);
        extraSec.appendChild(checkCard);
      }

      panelEl.appendChild(extraSec);
    }
  }

  function renderPreviewFeedback(container) {
    let box = container.querySelector(".preview-feedback");
    if (!box) {
      box = el("div", "preview-feedback");
      box.id = "preview-release-feedback";
      box.setAttribute("role", "status");
      box.textContent = "Liên kết tải xuống sẽ được kích hoạt sau khi phiên bản được phát hành.";
      container.appendChild(box);
    }
  }

  async function init() {
    try {
      const response = await fetch("./data/products.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      state.catalog = await response.json();
      const validIds = state.catalog.platformsOrder || ["windows", "linux", "android", "web"];
      state.activePlatformId = detectInitialPlatform(validIds);
      if (state.catalog.platforms.linux && state.catalog.platforms.linux.defaultFormatId) {
        state.linuxFormatId = state.catalog.platforms.linux.defaultFormatId;
      }
      renderTabs();
      renderPanel();
    } catch {
      panelEl.textContent = "";
      panelEl.appendChild(
        el(
          "p",
          "loading-text",
          "Không thể nạp dữ liệu cấu hình sản phẩm (data/products.json). Vui lòng mở trang qua máy chủ HTTP cục bộ hoặc kiểm tra lại tệp cấu hình."
        )
      );
    }
  }

  init();
})();
