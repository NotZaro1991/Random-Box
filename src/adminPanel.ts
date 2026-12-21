import { CATEGORY_LABELS, LEVEL_META, SPECIAL_TYPES } from './fortunes';
import { fortuneStore } from './fortuneStore';
import type { FortuneInput, FortuneRecord, FortuneSummary } from './types';

export interface AdminPanelOptions {
  dialogEl: HTMLDialogElement;
  onDatabaseUpdated?: (summary: FortuneSummary) => void;
  onToast: (message: string) => void;
}

export interface AdminPanelController {
  open: () => void;
}

function mustSelect<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing required element: ${selector}`);
  return el;
}

/**
 * Pure TypeScript Client-Side Fortune Admin Management Controller
 * - Runs 100% in browser with localStorage persistence
 * - Supports First-Run Admin Password Setup (salted SHA-256) or Login
 * - Full CRUD: Search, Filter, Create, Edit, Toggle Enable/Disable, Delete, Bulk Import/Export
 */
export function initAdminPanel({
  dialogEl,
  onDatabaseUpdated,
  onToast,
}: AdminPanelOptions): AdminPanelController {
  let currentPage = 1;
  let editingId: string | null = null;
  let armedDeleteId: string | null = null;

  const authView = mustSelect<HTMLElement>(dialogEl, '#adminAuthView');
  const authTitle = mustSelect<HTMLElement>(dialogEl, '#adminAuthTitle');
  const authDesc = mustSelect<HTMLElement>(dialogEl, '#adminAuthDesc');
  const authForm = mustSelect<HTMLFormElement>(dialogEl, '#adminAuthForm');
  const authPassInput = mustSelect<HTMLInputElement>(dialogEl, '#adminPasswordInput');
  const authConfirmWrap = mustSelect<HTMLElement>(dialogEl, '#adminPasswordConfirmWrap');
  const authConfirmInput = mustSelect<HTMLInputElement>(dialogEl, '#adminPasswordConfirmInput');
  const authSubmitBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminAuthSubmit');
  const authError = mustSelect<HTMLElement>(dialogEl, '#adminAuthError');

  const dashView = mustSelect<HTMLElement>(dialogEl, '#adminDashView');
  const statsBar = mustSelect<HTMLElement>(dialogEl, '#adminStatsBar');
  const searchInput = mustSelect<HTMLInputElement>(dialogEl, '#adminSearch');
  const filterCat = mustSelect<HTMLSelectElement>(dialogEl, '#adminFilterCat');
  const filterLevel = mustSelect<HTMLSelectElement>(dialogEl, '#adminFilterLevel');
  const filterStatus = mustSelect<HTMLSelectElement>(dialogEl, '#adminFilterStatus');
  const listWrap = mustSelect<HTMLElement>(dialogEl, '#adminFortuneList');
  const pagerInfo = mustSelect<HTMLElement>(dialogEl, '#adminPagerInfo');
  const prevPageBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminPrevPage');
  const nextPageBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminNextPage');

  const formTitle = mustSelect<HTMLElement>(dialogEl, '#adminFormTitle');
  const editorForm = mustSelect<HTMLFormElement>(dialogEl, '#adminEditorForm');
  const fCat = mustSelect<HTMLSelectElement>(dialogEl, '#fCat');
  const fLevel = mustSelect<HTMLSelectElement>(dialogEl, '#fLevel');
  const fSpecialWrap = mustSelect<HTMLElement>(dialogEl, '#fSpecialWrap');
  const fSpecial = mustSelect<HTMLSelectElement>(dialogEl, '#fSpecial');
  const fTitle = mustSelect<HTMLInputElement>(dialogEl, '#fTitle');
  const fMessage = mustSelect<HTMLTextAreaElement>(dialogEl, '#fMessage');
  const fGuidance = mustSelect<HTMLInputElement>(dialogEl, '#fGuidance');
  const fEnabled = mustSelect<HTMLInputElement>(dialogEl, '#fEnabled');
  const fCancelEdit = mustSelect<HTMLButtonElement>(dialogEl, '#fCancelEdit');
  const fSubmitBtn = mustSelect<HTMLButtonElement>(dialogEl, '#fSubmitBtn');

  const bulkToggleBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminBulkToggle');
  const bulkBox = mustSelect<HTMLElement>(dialogEl, '#adminBulkBox');
  const bulkTextarea = mustSelect<HTMLTextAreaElement>(dialogEl, '#adminBulkJson');
  const bulkImportBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminBulkImportBtn');
  const exportBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminExportBtn');
  const logoutBtn = mustSelect<HTMLButtonElement>(dialogEl, '#adminLogoutBtn');

  let authMode: 'setup' | 'login' = 'login';

  function showAuthError(msg: string): void {
    authError.textContent = msg || '';
    authError.classList.toggle('hidden', !msg);
  }

  function syncSpecialVisibility(): void {
    fSpecialWrap.classList.toggle('hidden', fLevel.value !== 'special');
  }

  function resetEditor(): void {
    editingId = null;
    formTitle.textContent = 'เพิ่มคำทำนายใหม่';
    fSubmitBtn.textContent = 'บันทึกคำทำนายใหม่';
    fCancelEdit.classList.add('hidden');
    fCat.value = 'all';
    fLevel.value = 'good';
    fSpecial.value = SPECIAL_TYPES[0];
    fTitle.value = '';
    fMessage.value = '';
    fGuidance.value = '';
    fEnabled.checked = true;
    syncSpecialVisibility();
  }

  function populateEditor(item: FortuneRecord): void {
    editingId = item.id;
    formTitle.textContent = `แก้ไขคำทำนาย (${item.id})`;
    fSubmitBtn.textContent = 'อัปเดตคำทำนาย';
    fCancelEdit.classList.remove('hidden');
    fCat.value = item.category;
    fLevel.value = item.level;
    fSpecial.value = item.specialType || SPECIAL_TYPES[0];
    fTitle.value = item.title;
    fMessage.value = item.message;
    fGuidance.value = item.guidance;
    fEnabled.checked = Boolean(item.enabled);
    syncSpecialVisibility();
    editorForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function refreshStatusAndRender(): void {
    showAuthError('');
    const st = fortuneStore.getAuthStatus();
    if (st.authenticated) {
      authView.classList.add('hidden');
      dashView.classList.remove('hidden');
      loadFortunes();
      return;
    }

    dashView.classList.add('hidden');
    authView.classList.remove('hidden');
    authPassInput.value = '';
    authConfirmInput.value = '';

    if (st.needsSetup) {
      authMode = 'setup';
      authTitle.textContent = 'ตั้งรหัสผ่านผู้ดูแลระบบครั้งแรก';
      authDesc.textContent =
        'กำหนดรหัสผ่านอย่างน้อย 6 ตัวอักษรเพื่อเปิดใช้งานระบบจัดการคลังคำทำนายในเครื่องนี้';
      authConfirmWrap.classList.remove('hidden');
      authSubmitBtn.textContent = 'ตั้งรหัสผ่านและเข้าสู่ระบบ';
    } else {
      authMode = 'login';
      authTitle.textContent = 'เข้าสู่ระบบผู้ดูแลคลังคำทำนาย';
      authDesc.textContent = 'กรอกรหัสผ่านผู้ดูแลระบบที่ตั้งค่าไว้เพื่อจัดการข้อความทั้งหมด';
      authConfirmWrap.classList.add('hidden');
      authSubmitBtn.textContent = 'เข้าสู่ระบบ';
    }
  }

  function renderStats(summary: FortuneSummary): void {
    statsBar.textContent = `ทั้งหมด ${summary.total} ข้อความ · เปิดใช้งาน ${summary.enabled} · ปิดอยู่ ${summary.disabled} · ด้านดี ${summary.byLevel.good} / ปานกลาง ${summary.byLevel.neutral} / ควรระวัง ${summary.byLevel.caution} / พิเศษ ${summary.byLevel.special}`;
  }

  function loadFortunes(): void {
    const pageSize = 25;
    const filtered = fortuneStore.list({
      category: filterCat.value,
      level: filterLevel.value,
      status: filterStatus.value,
      q: searchInput.value.trim(),
    });
    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const start = (safePage - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    const summary = fortuneStore.getSummary();

    renderStats(summary);
    if (onDatabaseUpdated) onDatabaseUpdated(summary);

    currentPage = safePage;
    pagerInfo.textContent = `หน้า ${safePage} / ${totalPages} (พบ ${totalFiltered} รายการ)`;
    prevPageBtn.disabled = safePage <= 1;
    nextPageBtn.disabled = safePage >= totalPages;

    listWrap.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = 'ไม่พบคำทำนายที่ตรงกับเงื่อนไขการค้นหา';
      listWrap.append(empty);
      return;
    }

    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = `admin-row${item.enabled ? '' : ' is-disabled'}`;

      const info = document.createElement('div');
      info.className = 'admin-row-info';

      const meta = document.createElement('div');
      meta.className = 'admin-row-meta';
      const lvLabel =
        item.level === 'special' && item.specialType
          ? `★ ${item.specialType}`
          : LEVEL_META[item.level]?.label || item.level;
      meta.textContent = `${CATEGORY_LABELS[item.category] || item.category} · ${lvLabel} · ${item.enabled ? 'เปิดใช้งาน' : 'ปิดชั่วคราว'}`;

      const title = document.createElement('strong');
      title.textContent = item.title;

      const msg = document.createElement('p');
      msg.textContent = `${item.message} — แนวทาง: ${item.guidance}`;

      info.append(meta, title, msg);

      const actions = document.createElement('div');
      actions.className = 'admin-row-actions';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'secondary';
      toggleBtn.textContent = item.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน';
      toggleBtn.addEventListener('click', () => {
        const res = fortuneStore.update(item.id, { enabled: !item.enabled });
        if (res.ok) {
          onToast(item.enabled ? 'ปิดใช้งานคำทำนายแล้ว' : 'เปิดใช้งานคำทำนายแล้ว');
          loadFortunes();
        }
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'secondary';
      editBtn.textContent = 'แก้ไข';
      editBtn.addEventListener('click', () => populateEditor(item));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'danger-btn';
      delBtn.textContent = armedDeleteId === item.id ? 'ยืนยันลบ?' : 'ลบ';
      delBtn.addEventListener('click', () => {
        if (armedDeleteId !== item.id) {
          armedDeleteId = item.id;
          delBtn.textContent = 'ยืนยันลบ?';
          return;
        }
        armedDeleteId = null;
        const res = fortuneStore.delete(item.id);
        if (res.ok) {
          if (editingId === item.id) resetEditor();
          onToast('ลบคำทำนายเรียบร้อยแล้ว');
          loadFortunes();
        }
      });

      actions.append(toggleBtn, editBtn, delBtn);
      row.append(info, actions);
      listWrap.append(row);
    });
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showAuthError('');
    const pw = authPassInput.value.trim();
    if (authMode === 'setup') {
      if (pw.length < 6) {
        showAuthError('กรุณาตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษร');
        return;
      }
      if (pw !== authConfirmInput.value.trim()) {
        showAuthError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
        return;
      }
      const res = await fortuneStore.setupFirstAdmin(pw);
      if (!res.ok) {
        showAuthError(res.error || 'ตั้งรหัสผ่านไม่สำเร็จ');
        return;
      }
    } else {
      const res = await fortuneStore.loginAdmin(pw);
      if (!res.ok) {
        showAuthError(res.error || 'เข้าสู่ระบบไม่สำเร็จ');
        return;
      }
    }
    resetEditor();
    onToast('เข้าสู่ระบบผู้ดูแลคลังคำทำนายแล้ว');
    refreshStatusAndRender();
  });

  fLevel.addEventListener('change', syncSpecialVisibility);
  fCancelEdit.addEventListener('click', resetEditor);

  editorForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload: FortuneInput = {
      category: fCat.value,
      level: fLevel.value,
      specialType: fLevel.value === 'special' ? fSpecial.value : null,
      title: fTitle.value.trim(),
      message: fMessage.value.trim(),
      guidance: fGuidance.value.trim(),
      enabled: fEnabled.checked,
    };

    const res = editingId ? fortuneStore.update(editingId, payload) : fortuneStore.create(payload);

    if (!res.ok) {
      onToast((res.errors || ['บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูล']).join(', '));
      return;
    }
    onToast(editingId ? 'อัปเดตคำทำนายเรียบร้อย' : 'เพิ่มคำทำนายใหม่เข้าฐานข้อมูลแล้ว');
    resetEditor();
    currentPage = 1;
    loadFortunes();
  });

  let searchTimer: number | undefined;
  searchInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      currentPage = 1;
      loadFortunes();
    }, 180);
  });

  [filterCat, filterLevel, filterStatus].forEach((sel) => {
    sel.addEventListener('change', () => {
      currentPage = 1;
      loadFortunes();
    });
  });

  prevPageBtn.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      loadFortunes();
    }
  });
  nextPageBtn.addEventListener('click', () => {
    currentPage += 1;
    loadFortunes();
  });

  bulkToggleBtn.addEventListener('click', () => {
    bulkBox.classList.toggle('hidden');
  });

  bulkImportBtn.addEventListener('click', () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(bulkTextarea.value);
    } catch {
      onToast('รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจสอบเครื่องหมายคำพูดและวงเล็บ');
      return;
    }
    const items = Array.isArray(parsed)
      ? parsed
      : (parsed as { fortunes?: unknown } | null)?.fortunes;
    const res = fortuneStore.bulkImport(items);
    if (!res.ok) {
      onToast((res.errors || ['นำเข้าข้อมูลไม่สำเร็จ']).join(', '));
      return;
    }
    bulkTextarea.value = '';
    bulkBox.classList.add('hidden');
    onToast(`นำเข้าคำทำนายเพิ่ม ${res.addedCount ?? 0} รายการเรียบร้อย!`);
    currentPage = 1;
    loadFortunes();
  });

  exportBtn.addEventListener('click', () => {
    const payload = fortuneStore.exportPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json; charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lucky-claw-fortunes-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('ดาวน์โหลดไฟล์ฐานข้อมูลคำทำนายแล้ว');
  });

  logoutBtn.addEventListener('click', () => {
    fortuneStore.logoutAdmin();
    onToast('ออกจากระบบผู้ดูแลแล้ว');
    refreshStatusAndRender();
  });

  resetEditor();

  return {
    open: () => {
      dialogEl.showModal();
      refreshStatusAndRender();
    },
  };
}
