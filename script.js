(() => {
  "use strict";

  const TRUCKY_API = "https://e.truckyapp.com/api/v1";
  const TRUCKY_HUB = "https://hub.truckyapp.com";
  const companies = {
    "41537": { name: "Expreso Internacional", shortName: "EXI", color: "exi", logo: "IMG/Logo EXI.png", hubUrl: "https://hub.truckyapp.com/company/41537" },
    "50766": { name: "Ormeño", shortName: "Ormeño", color: "ormeno", logo: "IMG/Logo Ormeño.png", hubUrl: "https://hub.truckyapp.com/company/50766" }
  };
  const fleetCategories = [
    "G8", "G7 15 M", "Busscar DD", "Busscar Panorámico", "Cargo", "Comil 1 piso", "Comil 2023",
    "G6", "G7 1200", "G7 Mercedes", "Irizar", "Zeus 3", "Zeus 5", "Grupal"
  ];
  const CACHE_KEY = "exi-ormeno-trucky-v3";
  const CACHE_TTL = 5 * 60 * 1000;
  const selectors = (selector, root = document) => [...root.querySelectorAll(selector)];
  const get = (id) => document.getElementById(id);
  let latestSnapshots = {};
  let telemetryCompanyFilter = "both";
  let rankingCompanyFilter = "both";
  let rankingPeriod = "month";
  let rankingVisibleCount = 8;

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const button = document.querySelector(".theme-toggle");
    const label = button.querySelector(".theme-label");
    const isDark = theme === "dark";
    button.setAttribute("aria-label", isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
    label.textContent = isDark ? "Oscuro" : "Claro";
    document.querySelector('meta[name="theme-color"]').content = isDark ? "#171b19" : "#f3f1eb";
  }

  setTheme("light");
  document.querySelector(".theme-toggle").addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });

  const menu = document.querySelector(".menu-toggle");
  const nav = get("site-nav");
  menu.addEventListener("click", () => {
    const isOpen = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(isOpen));
    menu.setAttribute("aria-label", isOpen ? "Cerrar navegación" : "Abrir navegación");
    nav.classList.toggle("is-open", isOpen);
  });
  selectors(".site-nav a").forEach((link) => link.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", "Abrir navegación");
    nav.classList.remove("is-open");
  }));

  selectors("[data-company-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      selectors("[data-company-filter]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      const filter = button.dataset.companyFilter;
      selectors(".company-dossier").forEach((card) => card.classList.toggle("is-hidden", filter !== "both" && card.dataset.company !== filter));
    });
  });

  const fleetTrack = get("fleet-track");
  const fleetViewport = get("fleet-viewport");
  const fleetDialog = get("fleet-dialog");
  const dialogTitle = get("fleet-dialog-title");
  const dialogCompany = document.querySelector(".dialog-company");
  let fleetOffset = 0;
  let autoplayTimer;
  let pointerStart = null;
  let dragging = false;

  fleetCategories.forEach((name, index) => {
    const companyId = index % 2 === 0 ? "41537" : "50766";
    const company = companies[companyId];
    const card = document.createElement("button");
    card.type = "button";
    card.className = "fleet-card";
    card.dataset.company = companyId;
    card.setAttribute("aria-label", `${name}, ${company.name}. Abrir detalle`);
    card.innerHTML = `<span class="fleet-meta"><span>UNIDAD ${String(index + 1).padStart(2, "0")}</span><b>${company.shortName}</b></span><span class="fleet-art" aria-hidden="true"><span class="coach-illustration"><span></span></span></span><h3>${name}</h3><span class="card-arrow" aria-hidden="true">↗</span>`;
    card.addEventListener("click", () => {
      dialogTitle.textContent = name;
      dialogCompany.textContent = company.name;
      fleetDialog.showModal();
    });
    fleetTrack.append(card);
  });

  function visibleFleetCards() {
    return selectors(".fleet-card:not([hidden])", fleetTrack);
  }

  function moveFleet(direction) {
    const cards = visibleFleetCards();
    if (!cards.length) return;
    const cardStep = cards[0].getBoundingClientRect().width + 14;
    const maxOffset = Math.max(0, fleetTrack.scrollWidth - fleetViewport.clientWidth);
    fleetOffset = direction > 0 && fleetOffset >= maxOffset - 2 ? 0 : Math.min(maxOffset, Math.max(0, fleetOffset + direction * cardStep));
    fleetTrack.style.transform = `translateX(-${fleetOffset}px)`;
  }

  function setFleetFilter(filter) {
    selectors(".fleet-card").forEach((card) => {
      card.hidden = filter !== "both" && card.dataset.company !== filter;
    });
    fleetOffset = 0;
    fleetTrack.style.transform = "translateX(0)";
    get("fleet-count").textContent = `${visibleFleetCards().length} MODELOS`;
    selectors("[data-fleet-filter]").forEach((button) => {
      const selected = button.dataset.fleetFilter === filter;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  selectors("[data-fleet-filter]").forEach((button) => button.addEventListener("click", () => setFleetFilter(button.dataset.fleetFilter)));
  get("fleet-prev").addEventListener("click", () => moveFleet(-1));
  get("fleet-next").addEventListener("click", () => moveFleet(1));
  fleetDialog.querySelector(".dialog-close").addEventListener("click", () => fleetDialog.close());
  fleetDialog.addEventListener("click", (event) => {
    if (event.target === fleetDialog) fleetDialog.close();
  });
  fleetViewport.addEventListener("pointerdown", (event) => {
    pointerStart = event.clientX;
    dragging = false;
  });
  fleetViewport.addEventListener("pointerup", (event) => {
    if (pointerStart !== null && Math.abs(event.clientX - pointerStart) > 50) {
      dragging = true;
      moveFleet(event.clientX < pointerStart ? 1 : -1);
    }
    pointerStart = null;
    window.setTimeout(() => { dragging = false; }, 0);
  });
  fleetViewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") moveFleet(1);
    if (event.key === "ArrowLeft") moveFleet(-1);
  });
  fleetTrack.addEventListener("click", (event) => {
    if (dragging && event.target.closest(".fleet-card")) event.stopPropagation();
  }, true);
  fleetViewport.addEventListener("mouseenter", () => window.clearInterval(autoplayTimer));
  fleetViewport.addEventListener("mouseleave", startAutoplay);
  fleetViewport.addEventListener("focusin", () => window.clearInterval(autoplayTimer));
  fleetViewport.addEventListener("focusout", startAutoplay);
  function startAutoplay() {
    window.clearInterval(autoplayTimer);
    autoplayTimer = window.setInterval(() => moveFleet(1), 4300);
  }
  startAutoplay();

  const tabButtons = selectors(".ranking-tabs [role='tab']");
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      tabButtons.forEach((tab) => {
        const selected = tab === button;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      get("ranking-panel").setAttribute("aria-labelledby", button.id);
      rankingPeriod = button.dataset.period;
      rankingVisibleCount = 8;
      renderRanking(latestSnapshots);
    });
  });
  selectors("[data-ranking-company]").forEach((button) => {
    button.addEventListener("click", () => {
      selectors("[data-ranking-company]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      rankingCompanyFilter = button.dataset.rankingCompany;
      rankingVisibleCount = 8;
      renderRanking(latestSnapshots);
    });
  });
  selectors("[data-telemetry-company]").forEach((button) => {
    button.addEventListener("click", () => {
      selectors("[data-telemetry-company]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      telemetryCompanyFilter = button.dataset.telemetryCompany;
      renderTelemetry(latestSnapshots);
    });
  });
  get("ranking-more").addEventListener("click", () => {
    rankingVisibleCount += 8;
    renderRanking(latestSnapshots);
  });

  function numberFrom(object, paths) {
    for (const path of paths) {
      const value = path.split(".").reduce((current, key) => current && current[key], object);
      if (typeof value === "number" && Number.isFinite(value)) return value;
      if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
    }
    return null;
  }

  function formatDistance(value) {
    return value === null ? "—" : `${new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 }).format(value)} km`;
  }

  function annualDistance(snapshot) {
    if (!snapshot || !snapshot.yearRange || snapshot.yearRange.length === 0) return null;
    let total = 0;
    for (const year of snapshot.yearRange) {
      const value = numberFrom(snapshot.yearlyStats && snapshot.yearlyStats[year], ["ets2.total_km"]);
      if (value === null) return null;
      total += value;
    }
    return total;
  }

  function monthlyDistance(snapshot) {
    return numberFrom(snapshot && snapshot.monthlyStats, ["ets2.total_km"]);
  }

  function isAdministrativeAccount(member) {
    const name = typeof member.name === "string" ? member.name : "";
    const normalized = name.replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    return normalized === "admin psv";
  }

  function isLeader(member) {
    const role = member.role && typeof member.role.name === "string" ? member.role.name : "";
    return /owner|admin|líder|lider|leader/i.test(role);
  }

  function renderTelemetry(dataById) {
    get("hero-km-exi").textContent = formatDistance(monthlyDistance(dataById["41537"]));
    get("hero-km-ormeno").textContent = formatDistance(monthlyDistance(dataById["50766"]));
    const grid = get("company-telemetry-grid");
    grid.replaceChildren();
    const ids = telemetryCompanyFilter === "both" ? Object.keys(companies) : [telemetryCompanyFilter];
    ids.forEach((id) => {
      const company = companies[id];
      const snapshot = dataById[id];
      const card = document.createElement("article");
      card.className = `company-telemetry-card ${company.color}`;
      card.dataset.company = id;
      const head = document.createElement("div");
      head.className = "company-telemetry-head";
      const logo = document.createElement("img");
      logo.src = company.logo;
      logo.alt = company.name;
      head.append(logo);
      card.append(head);
      const companyMemberCount = numberFrom(snapshot && snapshot.company, ["members_count"]);
      const memberCount = snapshot && Array.isArray(snapshot.members)
        ? snapshot.members.filter((member) => !isAdministrativeAccount(member)).length
        : companyMemberCount === null ? null : Math.max(0, companyMemberCount - 1);
      const values = [
        ["Km acumulados", formatDistance(annualDistance(snapshot)), "distance"],
        ["Km este mes", formatDistance(monthlyDistance(snapshot)), "distance"],
        ["Entregas este mes", formatCount(numberFrom(snapshot && snapshot.monthlyStats, ["ets2.jobs_completed"]))],
        ["Conductores", formatCount(memberCount)]
      ];
      const stats = document.createElement("dl");
      stats.className = "company-telemetry-stats";
      values.forEach(([label, value, metric]) => {
        const item = document.createElement("div");
        if (metric) item.dataset.metric = metric;
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.textContent = label;
        description.textContent = value;
        item.append(term, description);
        stats.append(item);
      });
      card.append(stats);
      grid.append(card);
    });
  }

  function formatCount(value) {
    return value === null ? "—" : new Intl.NumberFormat("es-PE").format(value);
  }

  function renderRanking(dataById) {
    const members = [];
    for (const id of Object.keys(companies)) {
      if (rankingCompanyFilter !== "both" && rankingCompanyFilter !== id) continue;
      const snapshot = dataById[id];
      if (!snapshot || !Array.isArray(snapshot.members)) continue;
      snapshot.members.forEach((member) => {
        if (isAdministrativeAccount(member)) return;
        members.push({
          ...member,
          companyId: id,
          score: rankingPeriod === "month"
            ? numberFrom(member, ["monthly_distance_km"])
            : numberFrom(member, ["total_driven_distance_km"]),
          scoreLabel: "km"
        });
      });
    }
    const ranked = members.filter((member) => member.score !== null)
      .sort((left, right) => right.score - left.score);
    const podium = selectors(".podium-place");
    const podiumOrder = [ranked[1], ranked[0], ranked[2]];
    podium.forEach((place, index) => {
      const member = podiumOrder[index];
      const avatar = place.querySelector(".podium-avatar");
      avatar.replaceChildren();
      place.classList.toggle("has-member", Boolean(member));
      if (!member) {
        avatar.textContent = "—";
        place.querySelector(".podium-name").textContent = "—";
        place.querySelector(".podium-company").textContent = "SIN DATOS";
        const distance = place.querySelector(".podium-distance");
        distance.className = "podium-distance";
        distance.textContent = "— km";
        place.querySelector(".podium-base").textContent = String(index === 0 ? 2 : index === 1 ? 1 : 3);
        return;
      }
      const name = typeof member.name === "string" && member.name.trim() ? member.name.trim() : "Conductor";
      if (member.avatar_url) {
        const image = document.createElement("img");
        image.src = member.avatar_url;
        image.alt = "";
        image.loading = "lazy";
        avatar.append(image);
      } else {
        avatar.textContent = name.slice(0, 1).toUpperCase();
      }
      place.querySelector(".podium-name").textContent = name;
      place.querySelector(".podium-company").textContent = companies[member.companyId].shortName;
      const distance = place.querySelector(".podium-distance");
      distance.className = `podium-distance ${companies[member.companyId].color}`;
      distance.textContent = `${formatCount(member.score)} ${member.scoreLabel}`;
      place.querySelector(".podium-base").textContent = String(index === 0 ? 2 : index === 1 ? 1 : 3);
    });
    get("ranking-empty").hidden = ranked.length > 0;
    get("ranking-empty").textContent = rankingPeriod === "month"
      ? "Trucky aún no registra conductores activos en el ranking mensual de esta selección."
      : "Todavía no hay kilómetros acumulados disponibles para esta selección.";
    const list = get("ranking-list");
    list.replaceChildren();
    ranked.slice(3, rankingVisibleCount).forEach((member, index) => {
      const row = document.createElement("div");
      row.className = `ranking-row ${companies[member.companyId].color}`;
      const position = document.createElement("span");
      position.className = "ranking-position";
      position.textContent = String(index + 4).padStart(2, "0");
      const userId = member.user_id || member.id;
      const profile = userId
        ? `${TRUCKY_HUB}/user/${encodeURIComponent(userId)}`
        : member.public_url || "";
      const name = document.createElement(profile ? "a" : "span");
      name.className = "ranking-driver-name";
      name.textContent = member.name || "Conductor";
      if (profile) {
        name.href = profile;
        name.target = "_blank";
        name.rel = "noopener noreferrer";
      }
      const driver = document.createElement("div");
      driver.className = "ranking-driver";
      const badge = document.createElement("small");
      badge.className = `ranking-company-badge ${companies[member.companyId].color}`;
      badge.textContent = companies[member.companyId].shortName;
      driver.append(name, badge);
      const score = document.createElement("strong");
      score.className = "ranking-score";
      score.textContent = `${formatCount(member.score)} ${member.scoreLabel}`;
      row.append(position, driver, score);
      list.append(row);
    });
    const more = get("ranking-more");
    more.hidden = ranked.length <= rankingVisibleCount;
    more.innerHTML = `Ver más <span aria-hidden="true">↓</span>`;
  }

  function displayConnection(state, message) {
    const element = get("connection-state");
    element.dataset.state = state;
    element.querySelector(".state-copy").textContent = message;
  }

  function readCache() {
    try {
      const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      return cache && Number.isFinite(cache.savedAt) && cache.companies ? cache : null;
    } catch (error) {
      console.warn("No se pudo leer la caché local de Trucky.", error);
      return null;
    }
  }

  function updateSyncTime(date) {
    get("last-sync").textContent = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short" }).format(date);
    get("last-sync").dateTime = date.toISOString();
  }

  async function requestTrucky(path, signal) {
    const response = await fetch(`${TRUCKY_API}${path}`, {
      signal,
      mode: "cors",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error(`Trucky respondió HTTP ${response.status}.`);
    return response.json();
  }

  async function loadCompanySnapshot(id, signal, now, previous) {
    const errors = [];
    const request = async (path) => {
      try {
        return await requestTrucky(path, signal);
      } catch (error) {
        errors.push({ path, error });
        return null;
      }
    };
    const company = await request(`/company/${id}`);
    const currentYear = now.getFullYear();
    const createdYear = company && company.created_at ? Number(String(company.created_at).slice(0, 4)) : null;
    const startYear = Number.isInteger(createdYear) && createdYear > 2000 && createdYear <= currentYear ? createdYear : null;
    const yearRange = startYear ? Array.from({ length: currentYear - startYear + 1 }, (_, index) => startYear + index) : [];
    const previousYearlyStats = (previous && previous.yearlyStats) || {};
    const yearsToFetch = yearRange.filter((year) => year === currentYear ||
      numberFrom(previousYearlyStats[year], ["ets2.total_km"]) === null);
    const month = now.getMonth() + 1;
    const [monthlyStats, membersResponse, ...yearlyResponses] = await Promise.all([
      request(`/company/${id}/stats/monthly?month=${month}&year=${currentYear}`),
      request(`/company/${id}/members?page=1&perPage=60&name=&role_id=&user_id=&include=`),
      ...yearsToFetch.map((year) => request(`/company/${id}/stats/yearly?year=${year}`))
    ]);
    const yearlyStats = { ...previousYearlyStats };
    yearsToFetch.forEach((year, index) => {
      const response = yearlyResponses[index];
      if (response) {
        yearlyStats[year] = response;
        if (numberFrom(response, ["ets2.total_km"]) === null) {
          errors.push({ path: `/company/${id}/stats/yearly?year=${year}`, error: new Error("La respuesta no incluye kilómetros de ETS2.") });
        }
      }
    });
    if (monthlyStats &&
      (numberFrom(monthlyStats, ["ets2.total_km"]) === null || numberFrom(monthlyStats, ["ets2.jobs_completed"]) === null)) {
      errors.push({ path: `/company/${id}/stats/monthly`, error: new Error("La respuesta no incluye los kilómetros y entregas de ETS2.") });
    }
    const rawMembers = membersResponse && Array.isArray(membersResponse.data) ? membersResponse.data : null;
    if (membersResponse && rawMembers === null) {
      errors.push({ path: `/company/${id}/members`, error: new Error("La respuesta de Trucky no incluye una lista de miembros.") });
    }
    const members = rawMembers
      ? await loadMonthlyMemberDistances(rawMembers, request, month, currentYear, errors)
      : null;
    if (company && yearRange.length === 0) {
      errors.push({ path: `/company/${id}`, error: new Error("El perfil no incluye un año de creación válido para calcular el acumulado.") });
    }
    return { company, monthlyStats, yearlyStats, yearRange, members, errors };
  }

  async function loadMonthlyMemberDistances(members, request, month, year, errors) {
    const enriched = members.map((member) => ({ ...member, monthly_distance_km: null }));
    const requests = enriched.reduce((pending, member, index) => {
      if (isAdministrativeAccount(member)) return pending;
      const userId = member.id || member.user_id;
      if (!userId) {
        errors.push({ error: new Error(`No se puede consultar el kilometraje mensual de ${member.name || "un miembro"} sin ID.`) });
        return pending;
      }
      pending.push({ member, index, userId });
      return pending;
    }, []);
    const batchSize = 4;
    for (let start = 0; start < requests.length; start += batchSize) {
      const batch = requests.slice(start, start + batchSize);
      await Promise.all(batch.map(async ({ index, userId, member }) => {
        const path = `/user/${encodeURIComponent(userId)}/stats/miles/monthly?month=${month}&year=${year}`;
        const stats = await request(path);
        const distance = numberFrom(stats, ["ets2.total"]);
        if (stats && distance === null) {
          errors.push({ path, error: new Error("La respuesta no incluye los kilómetros mensuales de ETS2.") });
        }
        enriched[index].monthly_distance_km = distance;
        if (distance === null) {
          enriched[index].monthly_distance_km = numberFrom(member, ["monthly_distance_km"]);
        }
      }));
    }
    return enriched;
  }

  function mergeSnapshot(fresh, previous) {
    if (!fresh) return previous || null;
    const previousMembers = new Map((previous && previous.members || []).map((member) => [String(member.id || member.user_id), member]));
    const members = fresh.members === null
      ? ((previous && previous.members) ?? null)
      : fresh.members.map((member) => {
        const previousMember = previousMembers.get(String(member.id || member.user_id));
        return {
          ...member,
          monthly_distance_km: member.monthly_distance_km ?? (previousMember && previousMember.monthly_distance_km) ?? null
        };
      });
    return {
      company: fresh.company || (previous && previous.company) || null,
      monthlyStats: fresh.monthlyStats || (previous && previous.monthlyStats) || null,
      yearlyStats: { ...((previous && previous.yearlyStats) || {}), ...fresh.yearlyStats },
      yearRange: fresh.yearRange.length ? fresh.yearRange : ((previous && previous.yearRange) || []),
      members,
      errors: fresh.errors
    };
  }

  function renderMembers(dataById) {
    const grid = get("members-grid");
    grid.replaceChildren();
    let renderedCount = 0;
    for (const id of Object.keys(companies)) {
      const snapshot = dataById[id];
      if (!snapshot || !Array.isArray(snapshot.members)) continue;
      const company = companies[id];
      const members = snapshot.members
        .filter((member) => !isAdministrativeAccount(member))
        .sort((left, right) => Number(isLeader(right)) - Number(isLeader(left)));
      const heading = document.createElement("div");
      heading.className = `member-group-heading ${company.color}`;
      const name = document.createElement("h3");
      name.className = "member-group-name";
      name.textContent = company.name;
      const count = document.createElement("span");
      count.textContent = `${members.length} ${members.length === 1 ? "miembro" : "miembros"}`;
      heading.append(name, count);
      grid.append(heading);
      if (members.length === 0) {
        const empty = document.createElement("p");
        empty.className = "members-empty";
        empty.textContent = "No hay perfiles públicos disponibles en esta empresa.";
        grid.append(empty);
        continue;
      }
      members.forEach((member) => {
        grid.append(createMemberCard(member, company));
        renderedCount += 1;
      });
    }
    if (renderedCount === 0) {
      const empty = document.createElement("p");
      empty.className = "members-empty";
      empty.textContent = "No se pudieron cargar los perfiles públicos de Trucky. Se volverán a consultar automáticamente.";
      grid.replaceChildren(empty);
    }
  }

  function createMemberCard(member, company) {
    const name = typeof member.name === "string" && member.name.trim() ? member.name.trim() : "Conductor";
    const leader = isLeader(member);
    const card = document.createElement("article");
    card.className = `member-card ${company.color}${leader ? " is-leader" : ""}`;
    const avatar = document.createElement("span");
    avatar.className = "member-avatar";
    const image = typeof member.avatar_url === "string" ? member.avatar_url : "";
    if (image) {
      const img = document.createElement("img");
      img.src = image;
      img.alt = "";
      img.loading = "lazy";
      img.addEventListener("error", () => {
        img.remove();
        avatar.textContent = name.slice(0, 1).toUpperCase();
      }, { once: true });
      avatar.append(img);
    } else {
      avatar.textContent = name.slice(0, 1).toUpperCase();
    }
    const details = document.createElement("div");
    details.className = "member-details";
    const memberName = document.createElement("strong");
    memberName.textContent = name;
    const badge = document.createElement("span");
    badge.className = `member-company-badge ${company.color}`;
    badge.textContent = company.shortName;
    details.append(memberName, badge);
    card.append(avatar, details);
    if (leader) {
      const leadership = document.createElement("span");
      leadership.className = "member-leadership";
      leadership.textContent = "Lider";
      card.append(leadership);
    }
    const profile = typeof member.public_url === "string" && member.public_url
      ? member.public_url
      : member.id ? `${TRUCKY_HUB}/user/${encodeURIComponent(member.id)}` : "";
    if (profile) {
      const link = document.createElement("a");
      link.className = "member-profile-link";
      link.href = profile;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `Ver perfil de ${name} en Trucky`);
      link.textContent = "↗";
      card.append(link);
    }
    return card;
  }

  async function refreshTrucky() {
    displayConnection("loading", "Conectando con Trucky…");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    const cached = readCache();
    const ids = Object.keys(companies);
    const results = await Promise.allSettled(ids.map((id) =>
      loadCompanySnapshot(id, controller.signal, new Date(), cached && cached.companies[id])));
    window.clearTimeout(timeout);
    const snapshots = {};
    const errors = [];
    results.forEach((result, index) => {
      const id = ids[index];
      if (result.status === "fulfilled") {
        snapshots[id] = mergeSnapshot(result.value, cached && cached.companies[id]);
        result.value.errors.forEach((entry) => errors.push(entry));
      } else {
        snapshots[id] = mergeSnapshot(null, cached && cached.companies[id]);
        errors.push({ error: result.reason });
      }
    });
    const hasLiveData = results.some((result) => result.status === "fulfilled" &&
      (result.value.company || result.value.monthlyStats || result.value.members));
    latestSnapshots = snapshots;
    renderTelemetry(snapshots);
    renderRanking(snapshots);
    renderMembers(snapshots);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        savedAt: errors.length === 0 || !cached ? Date.now() : cached.savedAt,
        companies: snapshots
      }));
    } catch (error) {
      console.warn("No se pudo guardar la caché local de Trucky.", error);
    }
    if (errors.length === 0) {
      updateSyncTime(new Date());
      displayConnection("online", "Conectado · actualización automática");
    } else {
      if (cached) {
        updateSyncTime(new Date(cached.savedAt));
        displayConnection("error", hasLiveData ? "Datos parciales · mostrando última copia donde falta información" : "Sin conexión · mostrando última copia");
      } else if (hasLiveData) {
        updateSyncTime(new Date());
        displayConnection("error", "Datos parciales · Trucky no respondió a todo");
      } else {
        displayConnection("error", "Sin conexión con Trucky");
      }
      console.info("No fue posible consultar Trucky desde esta página.", errors);
    }
  }

  const cached = readCache();
  if (cached) {
    updateSyncTime(new Date(cached.savedAt));
    latestSnapshots = cached.companies;
    renderTelemetry(cached.companies);
    renderRanking(cached.companies);
    renderMembers(cached.companies);
    displayConnection("loading", "Caché disponible · verificando Trucky…");
  } else {
    renderTelemetry({});
    renderRanking({});
    renderMembers({});
  }
  refreshTrucky();
  window.setInterval(() => refreshTrucky(), CACHE_TTL);

  const applicationForm = get("application-form");
  const applicationStatus = get("application-status");
  const applicationSubmit = get("application-submit");
  applicationForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!applicationForm.reportValidity()) return;

    applicationSubmit.disabled = true;
    applicationStatus.dataset.state = "sending";
    applicationStatus.textContent = "Enviando tu solicitud…";
    try {
      const response = await fetch(applicationForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(applicationForm)))
      });
      let result;
      try {
        result = await response.json();
      } catch (error) {
        throw new Error("El servidor respondió con un formato inesperado. Intenta más tarde.");
      }
      if (!response.ok) {
        throw new Error(result.message || "No se pudo enviar la solicitud. Intenta más tarde.");
      }
      applicationForm.reset();
      applicationStatus.dataset.state = "success";
      applicationStatus.textContent = result.message;
    } catch (error) {
      console.error("No se pudo enviar la solicitud de ingreso.", error);
      applicationStatus.dataset.state = "error";
      applicationStatus.textContent = error instanceof Error
        ? error.message
        : "No se pudo enviar la solicitud. Intenta más tarde.";
    } finally {
      applicationSubmit.disabled = false;
    }
  });

  get("current-year").textContent = new Date().getFullYear();
  const notice = get("community-notice");
  if (!sessionStorage.getItem("community-notice-seen")) notice.hidden = false;
  get("notice-accept").addEventListener("click", () => {
    notice.hidden = true;
    sessionStorage.setItem("community-notice-seen", "true");
    document.querySelector(".site-header").querySelector("a").focus();
  });
  notice.addEventListener("click", (event) => {
    if (event.target === notice) {
      notice.hidden = true;
      sessionStorage.setItem("community-notice-seen", "true");
    }
  });
})();
