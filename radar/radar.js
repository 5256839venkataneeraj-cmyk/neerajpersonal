(function () {
  'use strict';

  const CUSTOM_KEY = 'hackathon_radar_custom_events_v1';
  const API_URL_KEY = 'hackathon_radar_api_url_v1';
  const PROD_API_URL = 'https://hackathon-radar-api-12wr.onrender.com';

  // Synced with Hackathonradar-main/config/interests.json
  const INTEREST_SYNONYMS = {
    'ai/ml': ['ai', 'ml', 'ai/ml', 'artificial intelligence', 'machine learning', 'genai', 'llm', 'agent', 'agents', 'agentic', 'deep learning', 'nlp', 'physical ai', 'robotics', 'edge ai', 'data science', 'computer vision', 'voice ai'],
    'web': ['web', 'web3', 'frontend', 'backend', 'full stack', 'fullstack', 'react', 'next.js', 'nextjs', 'javascript', 'typescript', 'html', 'css', 'api', 'software development', 'saas', 'interface'],
    'design': ['design', 'ui', 'ux', 'ui/ux', 'figma', 'product design', 'speculative design', 'interface', 'creative', 'prototype', 'prototyping'],
    'blockchain': ['blockchain', 'web3', 'crypto', 'solidity', 'ethereum', 'defi', 'smart contract'],
    'cloud': ['cloud', 'aws', 'gcp', 'azure', 'kubernetes', 'docker', 'devops', 'serverless'],
    'fintech': ['fintech', 'finance', 'payments', 'banking'],
    'healthtech': ['healthtech', 'health', 'healthcare', 'medtech', 'longevity', 'biotech'],
    'hardware': ['hardware', 'iot', 'embedded', 'robotics', 'drone', 'uav', 'firmware', 'sensor'],
    'cybersecurity': ['cybersecurity', 'security', 'ctf', 'infosec', 'privacy'],
    'open source': ['open source', 'open-source', 'oss', 'github', 'winter of code'],
  };

  let apiData = null;
  let lastRenderedEvents = [];
  let lastCostSummary = null;
  let activeSection = 'all'; // 'all' | 'bengaluru' | 'online' | 'other'
  let toastTimer = 0;

  function classifySection(ev) {
    const mode = String(ev.mode || '').toLowerCase();
    const loc = `${ev.region || ''} ${ev.venue || ''}`.toLowerCase();
    const isBlr = /\b(bengaluru|bangalore|koramangala|indira\s*nagar|halasuru|hsr\s*layout|whitefield|jayanagar|malleswaram|jp\s*nagar|bellandur|electronic\s*city)\b/.test(loc);
    if (isBlr) return 'bengaluru';
    if (mode === 'online' || mode === 'hybrid' || /\bonline\b/.test(loc)) return 'online';
    return 'other';
  }
  let scanAbortController = null;
  let scanTimerId = 0;
  let scanStartedAt = 0;

  function formatElapsed(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function stopScanTimer(finalLabel, isSuccess) {
    if (scanTimerId) {
      clearInterval(scanTimerId);
      scanTimerId = 0;
    }
    const timerEl = document.getElementById('scan-timer');
    const cancelBtn = document.getElementById('cancel-scan-btn');
    if (cancelBtn) cancelBtn.hidden = true;
    if (timerEl && finalLabel) {
      timerEl.textContent = finalLabel;
      timerEl.className = `badge ${isSuccess ? 'badge--green' : 'badge--amber'}`;
    }
  }

  const esc = (s) =>
    String(s ?? 'not stated')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const safeUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
  };

  const displayVal = (val) => {
    if (val === 0) return '0';
    if (val === null || val === undefined) return 'Not stated';
    const s = String(val).trim();
    return !s || s.toLowerCase() === 'not stated' ? 'Not stated' : s;
  };

  // Format ISO dates/timestamps cleanly into readable IST strings
  function formatHumanDate(val, includeTime = false) {
    if (val === null || val === undefined) return 'Not stated';
    const s = String(val).trim();
    if (!s || s.toLowerCase() === 'not stated') return 'Not stated';

    // Date-only YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [y, m, d] = s.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(dt);
    }

    // Full ISO timestamp (with optional microseconds & offset)
    const normalized = s.replace(/(\.\d{3})\d+/, '$1');
    const parsed = Date.parse(normalized);
    if (!Number.isNaN(parsed)) {
      const dt = new Date(parsed);
      const datePart = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      }).format(dt);
      if (!includeTime && !/T\d{2}:\d{2}/.test(s)) return datePart;
      const timePart = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata',
      }).format(dt);
      return `${datePart} · ${timePart} IST`;
    }

    return s;
  }

  function formatCostBadge(cost) {
    if (!cost) return '';
    const s = Number(cost.search_calls || 0);
    const f = Number(cost.fetch_urls || 0);
    const a = Number(cost.agent_calls || 0);
    const usd = Number(cost.estimated_spend_usd || 0);
    if (s === 0 && f === 0 && a === 0 && usd === 0) return 'Cached · 0 API calls';
    const parts = [];
    if (f > 0) parts.push(`${f} fetch`);
    if (a > 0) parts.push(`${a} agent`);
    if (s > 0) parts.push(`${s} search`);
    const usdStr = usd > 0 ? ` · $${usd.toFixed(usd < 0.01 ? 4 : 2)}` : '';
    return `${parts.join(' · ')}${usdStr}`;
  }

  function updateConflictHint() {
    const hint = document.getElementById('filter-conflict-hint');
    if (!hint) return;
    const activeMode = (
      document.querySelector('.radar-chip-mode[aria-checked="true"]')?.getAttribute('data-mode-option') || 'any'
    ).toLowerCase();
    const regionRaw = (document.getElementById('input-region')?.value || '').trim();
    hint.hidden = !(activeMode === 'online' && regionRaw.length > 0);
  }

  function showToast(msg) {
    const el = document.getElementById('radar-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  function loadCustomEvents() {
    try {
      const raw = localStorage.getItem(CUSTOM_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomEvents(list) {
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getApiUrl() {
    const el = document.getElementById('input-api-url');
    return (el?.value || '').trim().replace(/\/+$/, '');
  }

  function parseIsoDay(val) {
    if (!val || typeof val !== 'string') return null;
    const m = val.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : null;
  }

  function todayIstIso() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function addDaysIso(isoDay, days) {
    const parts = isoDay.split('-').map(Number);
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
    return dt.toISOString().slice(0, 10);
  }

  function diffDays(targetIso, fromIso) {
    if (!targetIso || !fromIso) return null;
    const a = Date.parse(targetIso + 'T00:00:00Z');
    const b = Date.parse(fromIso + 'T00:00:00Z');
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    return Math.round((a - b) / 86400000);
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function parseTeamBounds(text) {
    if (!text || text.toLowerCase() === 'not stated') return null;
    const rangeM = text.match(/(\d+)\s*(?:-|to|–)\s*(\d+)/i);
    if (rangeM) {
      const a = Number(rangeM[1]);
      const b = Number(rangeM[2]);
      return [Math.min(a, b), Math.max(a, b)];
    }
    const singleM = text.match(/(?:team(?:\s+size)?\s*(?:of|:)?\s*)?(\d+)\s*members?/i);
    if (singleM) {
      const val = Number(singleM[1]);
      return [val, val];
    }
    return null;
  }

  function institutionMatches(text, inst) {
    const low = (text || '').toLowerCase();
    const aliases = ['vit', 'vitians', 'vit vellore', 'vit chennai', 'vit bhopal', 'vit ap', 'vellore institute of technology'];
    const instLow = (inst || '').trim().toLowerCase();
    if (instLow && !aliases.includes(instLow)) aliases.push(instLow);
    return aliases.some((a) => new RegExp(`\\b${escapeRegExp(a)}\\b`).test(low));
  }

  function evaluateEligibility(ev, profile) {
    const rawElig = (ev.eligibility_text || '').trim();
    const low = rawElig.toLowerCase();

    if (!rawElig || low === 'not stated') {
      const bounds = parseTeamBounds(ev.team_size || '');
      if (bounds && (profile.team_size < bounds[0] || profile.team_size > bounds[1])) {
        return ['likely eligible', `No eligibility exclusions stated, though team size is ${ev.team_size} while profile team size is ${profile.team_size}.`];
      }
      return ['unclear', 'No eligibility criteria stated on the event page.'];
    }

    if (/\b(women\s*only|female\s*only|girls\s*only|for\s*women|women-only|non-binary\s*only)\b/.test(low)) {
      return ['unclear', 'Event is gender-restricted and the student profile does not include gender.'];
    }
    if (/\b(by\s+invitation\s+only|invite[\s-]+only|invitation\s+only)\b/.test(low)) {
      return ['not eligible', 'Event is by invitation only.'];
    }
    if (/\b(subject\s+to\s+(?:host\s+)?approval|approval\s+required|subject\s+to\s+selection)\b/.test(low)) {
      return ['unclear', 'Registration is subject to host approval or selection.'];
    }
    if (/\b(open\s+to\s+all|all\s+colleges(?:\s+and\s+universities)?|open\s+to\s+students\s+from\s+all\s+colleges|anyone\s+can\s+(?:join|participate)|no\s+restrictions)\b/.test(low)) {
      const bounds = parseTeamBounds(ev.team_size || '');
      if (bounds && (profile.team_size < bounds[0] || profile.team_size > bounds[1])) {
        return ['likely eligible', `Open to all, though team size ${ev.team_size} differs from profile team size ${profile.team_size}.`];
      }
      return ['eligible', 'Event is explicitly open to all / students from all colleges.'];
    }

    const instMatch = rawElig.match(/(?:only\s+for\s+(?:students\s+of\s+)?|exclusively\s+for\s+|restricted\s+to\s+|open\s+(?:only\s+)?to\s+)([a-z0-9\s,&().-]+?)(?:\s+students?)?(?:$|[\.;,])/i);
    if (institutionMatches(rawElig, profile.institution) && (low.includes('only') || low.includes('vit'))) {
      return ['eligible', `Explicitly open to ${profile.institution} students.`];
    }
    if (instMatch && /\b(only|exclusively|restricted)\b/.test(low)) {
      const target = instMatch[1].trim();
      if (target && !/^(?:students|all|undergraduates?|postgraduates?|engineering|college|\d+(?:st|nd|rd|th))/i.test(target)) {
        if (!institutionMatches(target, profile.institution)) {
          return ['not eligible', `Restricted to students of ${target}, not ${profile.institution}.`];
        }
      }
    }

    const yearLimits = new Set();
    if (low.includes('final year')) yearLimits.add(4);
    const yearRe = /\b([1-5])(?:st|nd|rd|th)\b(?=[\s,\w/-]{0,20}\byear)/g;
    let ym;
    while ((ym = yearRe.exec(low)) !== null) yearLimits.add(Number(ym[1]));
    if (low.includes('fresher') || low.includes('first year')) yearLimits.add(1);
    if (low.includes('second year')) yearLimits.add(2);
    if (low.includes('third year')) yearLimits.add(3);
    if (low.includes('fourth year')) yearLimits.add(4);
    if (yearLimits.size > 0) {
      const sorted = Array.from(yearLimits).sort((a, b) => a - b);
      if (yearLimits.has(profile.year_of_study)) {
        return ['eligible', `Profile year ${profile.year_of_study} matches allowed year(s) [${sorted.join(', ')}].`];
      }
      return ['not eligible', `Restricted to year(s) ${sorted.join(', ')}; profile is year ${profile.year_of_study}.`];
    }
    if (low.includes('postgraduate only') && !low.includes('undergraduate')) {
      return profile.year_of_study >= 5
        ? ['eligible', 'Profile is postgraduate and matches postgraduate-only eligibility.']
        : ['not eligible', 'Restricted to postgraduate students.'];
    }

    const bounds = parseTeamBounds(rawElig) || parseTeamBounds(ev.team_size || '');
    if (bounds && (profile.team_size < bounds[0] || profile.team_size > bounds[1])) {
      return ['likely eligible', `Compatible if you adjust your team: team size is ${bounds[0]} to ${bounds[1]} members while profile team size is ${profile.team_size}.`];
    }
    if (/\b(undergraduate|engineering\s+students?|college\s+students?|students?\s+only)\b/.test(low)) {
      return ['likely eligible', 'Listed for undergraduate / engineering students with no college exclusion stated.'];
    }
    return ['unclear', 'Eligibility wording does not clearly confirm or exclude this student profile.'];
  }

  function parseRupeeAmount(prizeText) {
    if (!prizeText || prizeText.trim().toLowerCase() === 'not stated') return null;
    const low = prizeText.toLowerCase();
    const isRupees = ['₹', 'inr', 'rs', 'rupee', 'lakh', 'lac', 'crore'].some((t) => low.includes(t));
    if (!isRupees) return null;
    const m = low.match(/([\d,]+(?:\.\d+)?)\s*(crore|cr|lakh|lac|k)?/);
    if (!m) return null;
    let amount = Number(m[1].replace(/,/g, ''));
    if (Number.isNaN(amount)) return null;
    const unit = (m[2] || '').toLowerCase();
    if (unit === 'crore' || unit === 'cr') amount *= 10000000;
    else if (unit === 'lakh' || unit === 'lac') amount *= 100000;
    else if (unit === 'k') amount *= 1000;
    return amount;
  }

  function scoreEvent(ev, interests, profile, todayIso) {
    // 1. Interests (50)
    let intScore = 0;
    let intReason = 'interests 0/50 (no interests requested)';
    if (interests.length > 0) {
      const searchable = [
        ev.event_name || '',
        ...(ev.themes || []).filter((t) => t && t.toLowerCase() !== 'not stated'),
        ev.organiser && ev.organiser.toLowerCase() !== 'not stated' ? ev.organiser : '',
        ev.eligibility_text && ev.eligibility_text.toLowerCase() !== 'not stated' ? ev.eligibility_text : '',
      ]
        .join(' ')
        .toLowerCase();

      const evidence = [];
      interests.forEach((rawTag) => {
        const tag = rawTag.trim().toLowerCase();
        if (!tag) return;
        const kws = [...(INTEREST_SYNONYMS[tag] || [tag])];
        if (!kws.includes(tag)) kws.unshift(tag);
        const hit = kws.find((kw) =>
          new RegExp(`(?<![a-z0-9])${escapeRegExp(kw)}(?![a-z0-9])`).test(searchable)
        );
        if (hit) evidence.push(`${rawTag.trim()}->${hit}`);
      });
      intScore = Math.round((50 * evidence.length) / interests.length);
      intReason =
        evidence.length > 0
          ? `interests ${intScore}/50 (matched ${evidence.join(', ')})`
          : `interests 0/50 (no match for ${interests.join(', ')})`;
    }

    // 2. Urgency (30)
    const targetVal =
      ev.registration_deadline && ev.registration_deadline !== 'not stated'
        ? ev.registration_deadline
        : ev.start_date;
    const targetLabel =
      ev.registration_deadline && ev.registration_deadline !== 'not stated'
        ? 'deadline'
        : 'start';
    const targetIso = parseIsoDay(targetVal);
    let urgScore = 0;
    let urgReason = 'urgency 0/30 (date not stated)';
    let daysLeft = null;
    if (targetIso) {
      const d = diffDays(targetIso, todayIso);
      daysLeft = d;
      if (d < 0) {
        urgScore = 0;
        urgReason = `urgency 0/30 (${targetLabel} ${targetIso} passed)`;
      } else if (d <= 7) {
        urgScore = 30;
        urgReason = `urgency 30/30 (${targetLabel} ${targetIso}, ${d}d away)`;
      } else if (d <= 14) {
        urgScore = 20;
        urgReason = `urgency 20/30 (${targetLabel} ${targetIso}, ${d}d away)`;
      } else if (d <= 30) {
        urgScore = 10;
        urgReason = `urgency 10/30 (${targetLabel} ${targetIso}, ${d}d away)`;
      } else {
        urgScore = 5;
        urgReason = `urgency 5/30 (${targetLabel} ${targetIso}, ${d}d away)`;
      }
    }

    // 3. Prize (20)
    let przScore = 0;
    let przReason = 'prize 0/20 (not stated)';
    const rawPrize = String(ev.prize_pool || '').trim();
    if (rawPrize && rawPrize.toLowerCase() !== 'not stated') {
      const amt = parseRupeeAmount(rawPrize);
      if (amt === null) {
        przReason = `prize 0/20 (not in rupees: ${rawPrize})`;
      } else if (amt >= 100000) {
        przScore = 20;
        przReason = `prize 20/20 (${rawPrize})`;
      } else {
        przScore = 10;
        przReason = `prize 10/20 (${rawPrize})`;
      }
    }

    const [eligLabel, eligReason] = evaluateEligibility(ev, profile);
    const total = intScore + urgScore + przScore;
    let rankReason = `Total ${total}/100: ${intReason}; ${urgReason}; ${przReason}.`;
    if (eligLabel === 'not eligible') {
      rankReason += ' Sorted after eligible/unclear events.';
    }

    return {
      ...ev,
      days_left: daysLeft === null ? 'not stated' : daysLeft,
      eligibility_label: eligLabel,
      eligibility_reason: eligReason,
      match_score: total,
      rank_reason: rankReason,
      _isPast: daysLeft !== null && daysLeft < 0,
    };
  }

  function eligBadge(label) {
    const l = (label || 'unclear').toLowerCase();
    if (l === 'eligible') return { cls: 'badge--green', text: 'Eligible' };
    if (l === 'not eligible') return { cls: 'badge--red', text: 'Not eligible' };
    if (l === 'likely eligible') return { cls: 'badge--amber', text: 'Likely eligible' };
    return { cls: 'badge--amber', text: 'Unclear' };
  }

  function statusBadge(ev) {
    if (ev._isPast) return { cls: 'badge--muted', text: 'Past' };
    const s = (ev.status || 'unverified').toLowerCase();
    if (s === 'open') return { cls: 'badge--blue', text: 'Open' };
    if (s === 'closed' || s === 'cancelled') return { cls: 'badge--red', text: s[0].toUpperCase() + s.slice(1) };
    if (s === 'postponed') return { cls: 'badge--amber', text: 'Postponed' };
    return { cls: 'badge--muted', text: 'Unverified' };
  }

  function formatVenue(ev) {
    const v = String(ev.venue || 'not stated').trim();
    const r = String(ev.region || 'not stated').trim();
    const hasV = v && v.toLowerCase() !== 'not stated';
    const hasR = r && r.toLowerCase() !== 'not stated';
    if (hasV && hasR && !v.toLowerCase().includes(r.toLowerCase())) return `${v}, ${r}`;
    return hasV ? v : hasR ? r : 'Not stated';
  }

  function getActiveEventsPool() {
    const base = apiData && Array.isArray(apiData.events) ? apiData.events : [];
    const custom = loadCustomEvents();
    return [...custom, ...base];
  }

  function setChipPressed(chip, pressed) {
    chip.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  }

  function setActiveMode(modeVal) {
    const target = (modeVal || 'any').toLowerCase();
    document.querySelectorAll('.radar-chip-mode').forEach((btn) => {
      const match = (btn.getAttribute('data-mode-option') || '').toLowerCase() === target;
      btn.setAttribute('aria-checked', match ? 'true' : 'false');
    });
  }

  function renderResults(events, totalBeforeFilter) {
    lastRenderedEvents = events;
    const totalEl = document.getElementById('meta-total');
    const sourceEl = document.getElementById('meta-source');
    const retEl = document.getElementById('meta-retrieved');
    const costEl = document.getElementById('meta-cost');
    const apiExp = document.getElementById('api-explanation');
    const failedSec = document.getElementById('failed-section');
    const failedList = document.getElementById('failed-list');

    totalEl.textContent =
      totalBeforeFilter !== events.length
        ? `${events.length} of ${totalBeforeFilter} events`
        : `${events.length} ${events.length === 1 ? 'event' : 'events'}`;

    if (sourceEl) {
      sourceEl.textContent = apiData ? 'Fresh Live API' : 'Live API';
    }
    const rawRetAt = apiData?.retrieved_at;
    retEl.textContent = rawRetAt
      ? `Updated ${formatHumanDate(rawRetAt, true)}`
      : 'Waiting for fresh scan…';

    const costText = formatCostBadge(lastCostSummary);
    if (costEl) {
      costEl.textContent = costText;
      costEl.hidden = !costText;
    }

    if (apiExp) {
      if (apiData && apiData.explanation && events.length === 0) {
        apiExp.textContent =
          'Fresh scan finished with 0 matching events. Try setting Mode to "Any", clearing Region, or clicking "Reset filters" and running again.';
        apiExp.hidden = false;
      } else if (apiData && apiData.explanation) {
        apiExp.textContent = apiData.explanation;
        apiExp.hidden = false;
      } else {
        apiExp.hidden = true;
      }
    }

    const failed = apiData && Array.isArray(apiData.failed_sources) ? apiData.failed_sources : [];
    if (failedSec && failedList) {
      if (failed.length === 0) {
        failedSec.hidden = true;
        failedList.innerHTML = '';
      } else {
        failedSec.hidden = false;
        failedList.innerHTML = failed
          .map(
            (f) =>
              `<div class="radar-progress-row"><div><strong>${esc(f.name)}</strong> <span class="radar-hint">${esc(f.reason || '')}</span></div><span class="badge badge--red">${esc(f.code || 'error')}</span></div>`
          )
          .join('');
      }
    }

    const hasAny = events.length > 0;
    document.querySelectorAll('.export-btn').forEach((b) => {
      b.disabled = !hasAny;
    });

    const grid = document.getElementById('events-grid');
    const empty = document.getElementById('empty-none');

    // Bucket events into Bengaluru / Online / Other Cities
    const buckets = { bengaluru: [], online: [], other: [] };
    events.forEach((ev) => {
      buckets[classifySection(ev)].push(ev);
    });

    const cntAll = document.getElementById('seg-count-all');
    const cntBlr = document.getElementById('seg-count-bengaluru');
    const cntOnl = document.getElementById('seg-count-online');
    const cntOth = document.getElementById('seg-count-other');
    const tabOth = document.querySelector('.radar-seg-tab[data-section="other"]');
    if (cntAll) cntAll.textContent = String(events.length);
    if (cntBlr) cntBlr.textContent = String(buckets.bengaluru.length);
    if (cntOnl) cntOnl.textContent = String(buckets.online.length);
    if (cntOth) cntOth.textContent = String(buckets.other.length);
    if (tabOth) tabOth.hidden = buckets.other.length === 0;

    if (activeSection === 'other' && buckets.other.length === 0) {
      activeSection = 'all';
    }
    document.querySelectorAll('.radar-seg-tab').forEach((tab) => {
      tab.setAttribute('aria-selected', tab.getAttribute('data-section') === activeSection ? 'true' : 'false');
    });

    const visibleForExport = activeSection === 'all' ? events : buckets[activeSection] || [];
    lastRenderedEvents = visibleForExport;

    if (!hasAny || visibleForExport.length === 0) {
      grid.innerHTML = '';
      empty.hidden = false;
      const emptyTitle = document.getElementById('empty-title');
      const emptyDesc = document.getElementById('empty-desc');
      if (hasAny && visibleForExport.length === 0) {
        if (emptyTitle) emptyTitle.textContent = `No ${activeSection} events in current results`;
        if (emptyDesc) emptyDesc.textContent = 'Switch back to "All" to see events in other sections, or widen your filters and re-scan.';
      } else {
        if (emptyTitle) emptyTitle.textContent = 'No matching events';
        if (emptyDesc) emptyDesc.textContent = 'Try widening the time window, switching Mode to Any, or clearing Region — online hackathons rarely match a specific city.';
      }
      return;
    }
    empty.hidden = true;

    const renderCardHtml = (ev) => {
        const eb = eligBadge(ev.eligibility_label);
        const sb = statusBadge(ev);
        const startStr = formatHumanDate(ev.start_date, true);
        const endStr = formatHumanDate(ev.end_date, false);
        const deadlineStr = formatHumanDate(ev.registration_deadline, true);
        const dateStr = endStr !== 'Not stated' && endStr !== startStr ? `${startStr} → ${endStr}` : startStr;
        const themes = (ev.themes || []).filter((t) => t && t.toLowerCase() !== 'not stated');
        const themesHtml = themes.length
          ? `<div class="event-themes">${themes.map((t) => `<span class="theme-pill">${esc(t)}</span>`).join('')}</div>`
          : '';
        const sourceLinks = (ev.sources || [])
          .map((s) => {
            const href = safeUrl(s.url);
            if (!href) return esc(s.platform);
            return `<a class="source-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(s.platform)}</a>`;
          })
          .join(' · ');
        const regHref = safeUrl(ev.registration_url) || safeUrl(ev.event_url);
        const cta = regHref
          ? `<a class="glass sm" href="${esc(regHref)}" target="_blank" rel="noopener noreferrer">Open registration ↗</a>`
          : `<span class="badge badge--muted">No URL</span>`;
        const delBtn = ev._custom
          ? `<button type="button" class="btn-delete-custom" data-del-id="${esc(ev.id)}">Delete</button>`
          : '';

        const daysLabel =
          ev.days_left === 'not stated'
            ? 'Not stated'
            : ev.days_left < 0
            ? `${Math.abs(ev.days_left)}d ago`
            : ev.days_left === 0
            ? 'Today'
            : `${ev.days_left}d left`;

        return `
          <article class="event-card">
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div class="event-card-top">
                <div style="min-width:0;">
                  <h3 class="event-card-title">${esc(displayVal(ev.event_name))}</h3>
                  <p class="event-card-sub">${esc(displayVal(ev.organiser))} · ${esc(displayVal(ev.type))}</p>
                </div>
                <div class="event-badges">
                  <span class="badge ${eb.cls}">${eb.text}</span>
                  <span class="badge ${sb.cls}">${sb.text}</span>
                </div>
              </div>

              <dl class="event-dl">
                <div><dt>Date</dt><dd>${esc(dateStr)}</dd></div>
                <div><dt>Deadline</dt><dd>${esc(deadlineStr)}</dd></div>
                <div><dt>Days left</dt><dd>${esc(daysLabel)}</dd></div>
                <div><dt>Mode</dt><dd>${esc(displayVal(ev.mode))}</dd></div>
                <div><dt>Venue</dt><dd>${esc(formatVenue(ev))}</dd></div>
                <div><dt>Fee · Prize</dt><dd>${esc(displayVal(ev.fee))}${displayVal(ev.prize_pool) !== 'Not stated' ? ' · ' + esc(displayVal(ev.prize_pool)) : ''}</dd></div>
              </dl>

              ${themesHtml}

              <div class="event-reason-box">
                <div><strong>Eligibility:</strong> ${esc(displayVal(ev.eligibility_reason))}</div>
                <p class="event-quote">"${esc(displayVal(ev.eligibility_text))}"</p>
              </div>

              <div class="event-score-row">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="score-pill">Match ${esc(ev.match_score ?? 0)}/100</span>
                  <button type="button" class="why-btn" aria-expanded="false">Why this rank</button>
                </div>
                <div>${sourceLinks || ''}</div>
              </div>
              <div class="why-panel" hidden>${esc(displayVal(ev.rank_reason))}</div>
            </div>

            <div class="event-card-footer">
              <div>${delBtn}</div>
              <div>${cta}</div>
            </div>
          </article>
        `;
    };

    const sectionMeta = [
      { key: 'bengaluru', title: 'Bengaluru', sub: 'In-person & local meetups / hackathons', dotCls: 'radar-group-dot--blr' },
      { key: 'online', title: 'Online & Hybrid', sub: 'Join remotely from anywhere', dotCls: '' },
      { key: 'other', title: 'Other Cities & Global', sub: 'Events outside Bengaluru', dotCls: 'radar-group-dot--other' },
    ];

    const sectionsToShow = activeSection === 'all'
      ? sectionMeta.filter((s) => buckets[s.key].length > 0)
      : sectionMeta.filter((s) => s.key === activeSection && buckets[s.key].length > 0);

    grid.innerHTML = sectionsToShow
      .map(
        (sec) => `
        <section class="radar-group" aria-label="${esc(sec.title)} events">
          <div class="radar-group-head">
            <h3 class="radar-group-title">
              <span class="radar-group-dot ${sec.dotCls}" aria-hidden="true"></span>
              <span>${esc(sec.title)}</span>
              <span class="seg-count">${buckets[sec.key].length}</span>
            </h3>
            <span class="radar-group-sub">${esc(sec.sub)}</span>
          </div>
          <div class="radar-events-grid">
            ${buckets[sec.key].map(renderCardHtml).join('')}
          </div>
        </section>
      `
      )
      .join('');

    grid.querySelectorAll('.why-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const panel = btn.closest('article')?.querySelector('.why-panel');
        if (!panel) return;
        const nextHidden = !panel.hidden;
        panel.hidden = nextHidden;
        btn.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
      });
    });

    grid.querySelectorAll('.btn-delete-custom').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-id');
        const next = loadCustomEvents().filter((e) => String(e.id) !== String(id));
        saveCustomEvents(next);
        applyLiveFilters();
        showToast('Removed custom event');
      });
    });
  }

  function applyLiveFilters() {
    updateConflictHint();
    const pool = getActiveEventsPool();
    const days = Math.max(1, Number(document.getElementById('input-days').value || 60));
    const activeMode = (
      document.querySelector('.radar-chip-mode[aria-checked="true"]')?.getAttribute('data-mode-option') || 'any'
    ).toLowerCase();
    const interests = Array.from(document.querySelectorAll('.interest-chip[aria-pressed="true"]')).map((el) =>
      el.getAttribute('data-interest')
    );
    const regionRaw = document.getElementById('input-region').value.trim().toLowerCase();
    const checkedSources = new Set(
      Array.from(document.querySelectorAll('input[name="source"]:checked')).map((el) => el.value.toLowerCase())
    );
    const profile = {
      institution: document.getElementById('input-institution').value.trim() || 'VIT',
      year_of_study: Number(document.getElementById('input-year').value || 1),
      team_size: Number(document.getElementById('input-team-size').value || 1),
    };

    const todayIso = todayIstIso();
    const cutoff = addDaysIso(todayIso, days);
    const regionAliases = regionRaw ? new Set([regionRaw]) : null;
    if (regionAliases) {
      if (regionRaw === 'bangalore') regionAliases.add('bengaluru');
      if (regionRaw === 'bengaluru') regionAliases.add('bangalore');
    }

    const filtered = pool.filter((ev) => {
      const srcs = ev.sources || [];
      if (srcs.length > 0 && !ev._custom && !srcs.some((s) => checkedSources.has((s.platform || '').toLowerCase()))) {
        return false;
      }
      if (activeMode !== 'any' && (ev.mode || '').toLowerCase() !== activeMode) {
        return false;
      }
      if (regionAliases) {
        const hay = [ev.region, ev.venue]
          .filter((v) => v && v.toLowerCase() !== 'not stated')
          .join(' ')
          .toLowerCase();
        if (!hay || !Array.from(regionAliases).some((a) => hay.includes(a))) return false;
      }
      // Strictly after the present day: exclude anything that already started, ended, or passed deadline
      const startD = parseIsoDay(ev.start_date);
      const endD = parseIsoDay(ev.end_date);
      const dlD = parseIsoDay(ev.registration_deadline);
      if (typeof ev.days_left === 'number' && ev.days_left <= 0) return false;
      if (dlD && dlD <= todayIso) return false;
      if (startD) {
        if (startD <= todayIso) return false;
        if (startD > cutoff) return false;
      } else if (endD) {
        if (endD <= todayIso) return false;
      } else if (dlD && dlD > cutoff) {
        return false;
      }
      return true;
    });

    const scored = filtered
      .map((ev) => scoreEvent(ev, interests, profile, todayIso))
      .sort((a, b) => {
        const neA = a.eligibility_label === 'not eligible' ? 1 : 0;
        const neB = b.eligibility_label === 'not eligible' ? 1 : 0;
        if (neA !== neB) return neA - neB;
        if ((b.match_score || 0) !== (a.match_score || 0)) return (b.match_score || 0) - (a.match_score || 0);
        const dA = typeof a.days_left === 'number' && a.days_left >= 0 ? a.days_left : 9999;
        const dB = typeof b.days_left === 'number' && b.days_left >= 0 ? b.days_left : 9999;
        if (dA !== dB) return dA - dB;
        return String(a.event_name || '').localeCompare(String(b.event_name || ''));
      });

    renderResults(scored, pool.length);
  }

  // Client-side downloads (works statically on GitHub Pages!)
  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    const cols = ['event_name', 'organiser', 'type', 'start_date', 'registration_deadline', 'days_left', 'mode', 'venue', 'region', 'fee', 'prize_pool', 'eligibility_label', 'match_score', 'status', 'registration_url', 'themes'];
    const csvEsc = (v) => `"${String(Array.isArray(v) ? v.join('; ') : v ?? '').replace(/"/g, '""')}"`;
    const rows = [cols.join(','), ...lastRenderedEvents.map((ev) => cols.map((c) => csvEsc(ev[c])).join(','))];
    downloadBlob('\uFEFF' + rows.join('\r\n'), 'hackathon-radar-events.csv', 'text/csv;charset=utf-8');
    showToast('Exported CSV');
  }

  function exportJson() {
    downloadBlob(
      JSON.stringify({ retrieved_at: new Date().toISOString(), total_events: lastRenderedEvents.length, events: lastRenderedEvents }, null, 2),
      'hackathon-radar-events.json',
      'application/json'
    );
    showToast('Exported JSON');
  }

  function icsEsc(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  function exportIcs() {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Neeraj Babu//Hackathon Radar//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-TIMEZONE:Asia/Kolkata',
    ];
    lastRenderedEvents.forEach((ev, idx) => {
      const iso = parseIsoDay(ev.start_date) || parseIsoDay(ev.registration_deadline);
      if (!iso) return;
      const dt = iso.replace(/-/g, '');
      const uid = `radar-${idx}-${dt}@neerajbabu`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${todayIstIso().replace(/-/g, '')}T000000Z`,
        `DTSTART;VALUE=DATE:${dt}`,
        `SUMMARY:${icsEsc(ev.event_name)}`,
        `LOCATION:${icsEsc(formatVenue(ev))}`,
        `DESCRIPTION:${icsEsc(`Eligibility: ${ev.eligibility_label} | Match: ${ev.match_score}/100 | ${ev.registration_url || ev.event_url || ''}`)}`,
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    downloadBlob(lines.join('\r\n'), 'hackathon-radar-events.ics', 'text/calendar;charset=utf-8');
    showToast('Exported .ics calendar');
  }

  // Always run a fresh live scan (fresh=true) against the Hackathon Radar API
  async function runScan(e) {
    if (e && e.preventDefault) e.preventDefault();
    const errBox = document.getElementById('scan-error');
    errBox.hidden = true;
    const apiBase = getApiUrl();

    if (!apiBase) {
      errBox.textContent = 'Enter your running Hackathon Radar API URL (e.g. http://127.0.0.1:8000) to run a fresh scan.';
      errBox.hidden = false;
      return;
    }

    try {
      localStorage.setItem(API_URL_KEY, apiBase);
    } catch {
      // ignore
    }

    const checkedSources = Array.from(document.querySelectorAll('input[name="source"]:checked')).map((el) => el.value);
    if (!checkedSources.length) {
      errBox.textContent = 'Select at least one source before scanning.';
      errBox.hidden = false;
      return;
    }

    const payload = {
      time_window_days: Number(document.getElementById('input-days').value || 60),
      interests: Array.from(document.querySelectorAll('.interest-chip[aria-pressed="true"]')).map((el) =>
        el.getAttribute('data-interest')
      ),
      mode: document.querySelector('.radar-chip-mode[aria-checked="true"]')?.getAttribute('data-mode-option') || 'any',
      region: document.getElementById('input-region').value.trim() || null,
      profile: {
        institution: document.getElementById('input-institution').value.trim() || 'VIT',
        year_of_study: Number(document.getElementById('input-year').value || 1),
        team_size: Number(document.getElementById('input-team-size').value || 1),
      },
      sources: checkedSources,
    };

    const btn = document.getElementById('scan-btn');
    const sweep = document.getElementById('hero-radar-sweep');
    const progSec = document.getElementById('progress-section');
    const progList = document.getElementById('progress-list');
    const timerEl = document.getElementById('scan-timer');
    const cancelBtn = document.getElementById('cancel-scan-btn');
    const phaseNote = document.getElementById('scan-phase-note');
    const state = {};
    checkedSources.forEach((s) => (state[s] = { source: s, state: 'waiting', detail: 'queued' }));

    const paintProg = () => {
      progList.innerHTML = Object.values(state)
        .map((it) => {
          const cls =
            it.state === 'done'
              ? 'badge--green'
              : it.state === 'failed'
              ? 'badge--red'
              : it.state === 'scanning'
              ? 'badge--blue'
              : 'badge--muted';
          return `<div class="radar-progress-row"><div><strong>${esc(it.source)}</strong> <span class="radar-hint">${esc(it.detail || '')}</span></div><span class="badge ${cls}">${esc(it.state)}</span></div>`;
        })
        .join('');
    };

    if (scanAbortController) {
      scanAbortController.abort();
      scanAbortController = null;
    }
    scanAbortController = new AbortController();
    scanStartedAt = Date.now();
    stopScanTimer();
    if (timerEl) {
      timerEl.className = 'badge badge--blue';
      timerEl.textContent = '00:00 elapsed';
    }
    if (cancelBtn) cancelBtn.hidden = false;
    if (phaseNote) {
      phaseNote.textContent =
        checkedSources.some((s) => s === 'luma' || s === 'unstop')
          ? 'Streaming live from your API server. Luma & Unstop run browser agents (typically 1–3 min on first run; Devfolio finishes faster).'
          : 'Streaming live from your API server…';
    }
    scanTimerId = window.setInterval(() => {
      if (timerEl) {
        timerEl.textContent = `${formatElapsed(Date.now() - scanStartedAt)} elapsed`;
      }
    }, 1000);

    progSec.hidden = false;
    paintProg();
    btn.disabled = true;
    btn.textContent = 'Scanning…';
    sweep?.classList.add('radar-sweep-fast');

    let finishedOk = false;
    let wasCancelled = false;
    try {
      const resp = await fetch(`${apiBase}/run?fresh=true`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: scanAbortController.signal,
      });
      if (resp.status === 409) {
        let detail = 'A scan is already running on the server — please wait a moment and try again.';
        try {
          const j = await resp.json();
          if (j?.detail) detail = j.detail;
        } catch {
          // ignore
        }
        throw new Error(detail);
      }
      if (!resp.ok) throw new Error(`API returned ${resp.status}`);
      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() || '';
        for (const block of parts) {
          const ln = block.split('\n').find((x) => x.startsWith('data: '));
          if (!ln) continue;
          const msg = JSON.parse(ln.slice(6));
          if (msg.type === 'source_status') {
            state[msg.source] = msg;
            paintProg();
          } else if (msg.type === 'result') {
            if (msg.error) throw new Error(msg.error);
            apiData = msg.data;
            lastCostSummary = msg.cost_summary || null;
            applyLiveFilters();
            finishedOk = true;
            showToast('Live scan complete');
          }
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        wasCancelled = true;
        showToast('Scan cancelled');
      } else {
        const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(apiBase);
        errBox.textContent = err.message && err.message.includes('already running')
          ? err.message
          : isLocal
          ? `Could not reach local API at ${apiBase} (${err.message}). Make sure start-api.ps1 is running.`
          : `Could not reach live API at ${apiBase} (${err.message}). It may be waking up from sleep (~30–50s) — wait a moment and click Run fresh scan.`;
        errBox.hidden = false;
      }
    } finally {
      const elapsed = formatElapsed(Date.now() - scanStartedAt);
      scanAbortController = null;
      if (wasCancelled) {
        stopScanTimer(`Cancelled at ${elapsed}`, false);
      } else if (finishedOk) {
        stopScanTimer(`Fresh scan done in ${elapsed}`, true);
      } else {
        stopScanTimer(`Stopped at ${elapsed}`, false);
      }
      btn.disabled = false;
      btn.textContent = 'Run fresh scan';
      sweep?.classList.remove('radar-sweep-fast');
    }
  }

  // Modal controls for + Add event
  function openModal() {
    const dateEl = document.getElementById('ev-date');
    if (dateEl) {
      dateEl.min = addDaysIso(todayIstIso(), 1);
    }
    document.getElementById('add-modal').hidden = false;
    setTimeout(() => document.getElementById('ev-name')?.focus(), 30);
  }

  function closeModal() {
    document.getElementById('add-modal').hidden = true;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const isLocalHost =
      location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    const savedApi = (() => {
      try {
        return localStorage.getItem(API_URL_KEY) || '';
      } catch {
        return '';
      }
    })();
    const isStaleLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(savedApi);
    if (isStaleLocal) {
      try {
        localStorage.removeItem(API_URL_KEY);
      } catch {
        // ignore storage errors
      }
    }
    const defaultApi = (!isStaleLocal && savedApi) || PROD_API_URL;
    const apiInputEl = document.getElementById('input-api-url');
    if (defaultApi && apiInputEl) apiInputEl.value = defaultApi;
    apiInputEl?.addEventListener('change', () => {
      const v = getApiUrl();
      try {
        if (v) localStorage.setItem(API_URL_KEY, v);
        else localStorage.removeItem(API_URL_KEY);
      } catch {
        // ignore storage errors
      }
    });

    document.querySelectorAll('.radar-seg-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeSection = tab.getAttribute('data-section') || 'all';
        applyLiveFilters();
      });
    });

    document.querySelectorAll('.interest-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        setChipPressed(chip, chip.getAttribute('aria-pressed') !== 'true');
        applyLiveFilters();
      });
    });

    document.querySelectorAll('.radar-chip-mode').forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveMode(btn.getAttribute('data-mode-option'));
        applyLiveFilters();
      });
    });

    ['input-days', 'input-institution', 'input-year', 'input-team-size', 'input-region'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', applyLiveFilters);
        el.addEventListener('change', applyLiveFilters);
      }
    });
    document.querySelectorAll('input[name="source"]').forEach((el) => el.addEventListener('change', applyLiveFilters));

    function resetAllFilters() {
      activeSection = 'all';
      document.getElementById('input-days').value = '60';
      document.getElementById('input-region').value = '';
      setActiveMode('any');
      document.querySelectorAll('input[name="source"]').forEach((el) => {
        el.checked = true;
      });
      document.querySelectorAll('.interest-chip').forEach((chip) => {
        setChipPressed(chip, chip.getAttribute('data-interest') === 'ai/ml');
      });
      applyLiveFilters();
      showToast('Filters reset — click Run fresh scan');
    }

    document.getElementById('scan-form').addEventListener('submit', runScan);
    document.getElementById('form-reset-btn')?.addEventListener('click', resetAllFilters);
    document.getElementById('empty-reset-btn')?.addEventListener('click', resetAllFilters);
    document.getElementById('empty-scan-btn')?.addEventListener('click', () => runScan());
    document.getElementById('cancel-scan-btn')?.addEventListener('click', () => {
      if (scanAbortController) scanAbortController.abort();
    });
    document.getElementById('export-csv').addEventListener('click', exportCsv);
    document.getElementById('export-json').addEventListener('click', exportJson);
    document.getElementById('export-ics').addEventListener('click', exportIcs);

    document.getElementById('open-add-btn').addEventListener('click', openModal);
    document.getElementById('hero-add-btn').addEventListener('click', openModal);
    document.getElementById('close-add-btn').addEventListener('click', closeModal);
    document.getElementById('add-modal').addEventListener('click', (e) => {
      if (e.target.id === 'add-modal') closeModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('add-modal').hidden) closeModal();
    });

    document.getElementById('add-event-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ev-name').value.trim();
      if (!name) return;
      const dateVal = document.getElementById('ev-date').value;
      if (dateVal && dateVal <= todayIstIso()) {
        showToast('Please pick a date after today');
        document.getElementById('ev-date')?.focus();
        return;
      }
      const themesRaw = document.getElementById('ev-themes').value.trim();
      const urlVal = document.getElementById('ev-url').value.trim();
      const platform = document.getElementById('ev-platform').value;
      const customEv = {
        id: 'custom-' + Date.now(),
        _custom: true,
        event_name: name,
        organiser: document.getElementById('ev-org').value.trim() || 'not stated',
        type: 'hackathon',
        start_date: dateVal || 'not stated',
        end_date: 'not stated',
        registration_deadline: dateVal || 'not stated',
        mode: document.getElementById('ev-mode').value,
        venue: document.getElementById('ev-region').value.trim() || 'not stated',
        region: document.getElementById('ev-region').value.trim() || 'not stated',
        fee: document.getElementById('ev-fee').value.trim() || 'not stated',
        prize_pool: document.getElementById('ev-prize').value.trim() || 'not stated',
        team_size: document.getElementById('ev-team').value.trim() || 'not stated',
        eligibility_text: document.getElementById('ev-elig').value.trim() || 'not stated',
        themes: themesRaw ? themesRaw.split(',').map((t) => t.trim()).filter(Boolean) : [],
        status: 'open',
        link_verified: Boolean(safeUrl(urlVal)),
        registration_url: urlVal || '',
        event_url: urlVal || '',
        sources: [{ platform, url: urlVal || '' }],
      };
      const list = loadCustomEvents();
      list.unshift(customEv);
      saveCustomEvents(list);
      e.target.reset();
      closeModal();
      applyLiveFilters();
      showToast(`Added: ${name}`);
    });

    // Smooth fade transition between Radar <-> Home / Belt (matching Home -> Belt)
    const shellEl = document.querySelector('.radar-shell');
    try {
      if (sessionStorage.getItem('fromExplore') === '1') {
        sessionStorage.removeItem('fromExplore');
        if (shellEl) {
          shellEl.classList.remove('radar-shell--in');
          shellEl.classList.add('radar-shell--explore-in');
        }
      }
    } catch {
      // ignore storage errors
    }

    const fade = document.getElementById('explore-fade');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.addEventListener('pageshow', (e) => {
      if (e.persisted && fade) fade.classList.remove('is-on');
    });
    document.querySelectorAll('a[data-fade-nav], a.brand, a[href="../index.html#home"], a[href="../belt/index.html"], a[href="../pulse/index.html"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const href = link.getAttribute('href');
        try {
          sessionStorage.setItem('fromExplore', '1');
        } catch {
          // ignore storage errors
        }
        if (reduce || !fade) {
          location.href = href;
          return;
        }
        fade.classList.add('is-on');
        setTimeout(() => {
          location.href = href;
        }, 420);
      });
    });

    // No sample data: load latest server results if available, otherwise run one fresh scan when backend is idle
    applyLiveFilters();
    if (defaultApi) {
      const apiRoot = defaultApi.replace(/\/+$/, '');
      const emptyDesc = document.getElementById('empty-desc');
      const usingLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(defaultApi);
      if (emptyDesc && !usingLocal) {
        emptyDesc.textContent = `Connecting to live API (${defaultApi}) — first wake-up can take ~30–50s…`;
      }
      fetch(`${apiRoot}/health`)
        .then(async (r) => {
          if (!r.ok) {
            if (emptyDesc) {
              emptyDesc.textContent = usingLocal
                ? `Backend at ${defaultApi} is not responding. Start hackathon-radar-api/start-api.ps1 and click "Run fresh scan".`
                : `Live API at ${defaultApi} returned ${r.status}. Wait a moment and click "Run fresh scan".`;
            }
            return;
          }
          const health = await r.json().catch(() => ({}));
          const latestResp = await fetch(`${apiRoot}/results/latest`).catch(() => null);
          if (latestResp && latestResp.ok) {
            const latestData = await latestResp.json().catch(() => null);
            if (latestData && Array.isArray(latestData.events) && latestData.events.length > 0) {
              apiData = latestData;
              applyLiveFilters();
              return;
            }
          }
          if (health.scan_running && !health.scan_stale) {
            if (emptyDesc) {
              emptyDesc.textContent = `A live scan is already running on the server (${Math.round(health.scan_elapsed_seconds || 0)}s elapsed). Wait a moment and click "Run fresh scan".`;
            }
            return;
          }
          runScan();
        })
        .catch(() => {
          if (emptyDesc) {
            emptyDesc.textContent = usingLocal
              ? `Start hackathon-radar-api/start-api.ps1 (port 8000) to fetch live hackathons, then click "Run fresh scan".`
              : `Live API at ${defaultApi} is waking up or unreachable. Wait a few seconds and click "Run fresh scan".`;
          }
        });
    }
  });
})();
