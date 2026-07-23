// School Information System Core JS
// Implements router, authentication, views, state management, and actions.

// 1. Session State & Routing
let currentUser = JSON.parse(localStorage.getItem("nef_current_user")) || null;

// Routing State
let currentHash = window.location.hash || "#login";
// Pagination, Sorting & Search States
let tableStates = {
  students: {
    page: 1,
    limit: 100,
    search: "",
    sortBy: "studentId",
    sortOrder: "asc",
    showFiltersPanel: false,
    advanced: {
      school: "all",
      teacherId: "all",
      grade: "all",
      gender: "all",
      disability: "all",
      result: "all",
      enrollmentStatus: "all",
      admissionYear: "all",
      graduationYear: "all",
      ageRange: "all",
      orphan: "all",
      refugee: "all",
      citizenship: "all",
      residency: "all",
      motherTongue: "all",
      speakUrdu: "all",
      childLabor: "all",
      house: "all"
    }
  },
  teachers: { page: 1, limit: 100, search: "", filter: "all", sortBy: "teacherId", sortOrder: "asc" },
  schools: { page: 1, limit: 100, search: "", filter: "all", sortBy: "schoolCode", sortOrder: "asc" },
  myStudents: { page: 1, limit: 100, search: "", sortBy: "studentId", sortOrder: "asc" }
};

// Generic Dataset Sorter
function sortDataset(data, sortBy, sortOrder) {
  if (!sortBy) return data;
  return [...data].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];
    
    if (valA === undefined || valA === null) valA = "";
    if (valB === undefined || valB === null) valB = "";
    
    // Check if numeric or string
    const isNumA = !isNaN(valA) && !isNaN(parseFloat(valA)) && String(valA).trim() !== "";
    const isNumB = !isNaN(valB) && !isNaN(parseFloat(valB)) && String(valB).trim() !== "";
    
    if (isNumA && isNumB) {
      return sortOrder === "asc" ? parseFloat(valA) - parseFloat(valB) : parseFloat(valB) - parseFloat(valA);
    }
    
    valA = String(valA).toLowerCase();
    valB = String(valB).toLowerCase();
    
    return sortOrder === "asc" 
      ? valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' })
      : valB.localeCompare(valA, undefined, { numeric: true, sensitivity: 'base' });
  });
}

// Slice page datasets helper
function getPageData(dataset, state) {
  const total = dataset.length;
  const limit = state.limit === "all" ? total : (parseInt(state.limit) || 100);
  const totalPages = Math.ceil(total / limit) || 1;
  if (state.page > totalPages) state.page = totalPages;
  const startIndex = (state.page - 1) * limit;
  const endIndex = Math.min(startIndex + limit, total);
  const pageData = dataset.slice(startIndex, endIndex);
  return { pageData, startIndex, endIndex, total, totalPages };
}

// Header HTML Generator for Sortable columns
function getHeaderHTML(tableName, columnKey, displayName) {
  const state = tableStates[tableName];
  let icon = "chevrons-up-down";
  if (state.sortBy === columnKey) {
    icon = state.sortOrder === "asc" ? "chevron-up" : "chevron-down";
  }
  return `
    <th class="sortable" onclick="handleTableSort('${tableName}', '${columnKey}')" title="Sort by ${displayName}">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:0.25rem;">
        <span>${displayName}</span>
        <i data-lucide="${icon}" style="width:14px; height:14px; ${state.sortBy === columnKey ? 'color: var(--primary);' : ''}"></i>
      </div>
    </th>
  `;
}

// Limit Selector HTML Generator
function getLimitSelectorHTML(tableName) {
  const state = tableStates[tableName];
  return `
    <div style="display:flex; align-items:center; gap:0.5rem; font-size:0.875rem; color: var(--text-secondary);">
      <span>Show</span>
      <select class="filter-select" id="${tableName}-limit-select" style="padding: 0.25rem 2rem 0.25rem 0.75rem; width: auto; height: 34px; line-height: 1.2;" onchange="handleTableLimitChange('${tableName}', this.value)">
        <option value="25" ${state.limit == 25 ? "selected" : ""}>25</option>
        <option value="50" ${state.limit == 50 ? "selected" : ""}>50</option>
        <option value="100" ${state.limit == 100 ? "selected" : ""}>100</option>
        <option value="all" ${state.limit === "all" ? "selected" : ""}>All</option>
      </select>
      <span>records</span>
    </div>
  `;
}

// Pagination Controls HTML Generator
function renderPaginationHTML(tableName, startIndex, endIndex, total, totalPages, state) {
  if (state.limit === "all" || total <= (parseInt(state.limit) || 100)) {
    return `
      <div style="display:flex; justify-content:space-between; width:100%; align-items:center; flex-wrap:wrap; gap:1rem;">
        <div>Showing <strong>${total}</strong> of <strong>${total}</strong> records</div>
        <div class="pagination-buttons" style="display: none;"></div>
      </div>
    `;
  }
  
  return `
    <div>Showing <strong>${total > 0 ? startIndex + 1 : 0}</strong> to <strong>${endIndex}</strong> of <strong>${total}</strong> records</div>
    <div class="pagination-buttons">
      <button class="pagination-btn" id="${tableName}-prev-btn" ${state.page === 1 ? "disabled" : ""}>Previous</button>
      <button class="pagination-btn" id="${tableName}-next-btn" ${state.page === totalPages ? "disabled" : ""}>Next</button>
    </div>
  `;
}

// Event handlers
function handleTableLimitChange(tableName, limit) {
  const state = tableStates[tableName];
  if (!state) return;
  state.limit = limit;
  state.page = 1;
  
  if (tableName === "students") {
    renderStudentsTable();
  } else if (tableName === "teachers") {
    renderTeachersTable();
  } else if (tableName === "schools") {
    renderSchoolsTable();
  }
}
window.handleTableLimitChange = handleTableLimitChange;

function handleTableSort(tableName, columnKey) {
  const state = tableStates[tableName];
  if (!state) return;
  
  if (state.sortBy === columnKey) {
    state.sortOrder = state.sortOrder === "asc" ? "desc" : "asc";
  } else {
    state.sortBy = columnKey;
    state.sortOrder = "asc";
  }
  state.page = 1;
  
  if (tableName === "students") {
    renderStudentsTable();
  } else if (tableName === "teachers") {
    renderTeachersTable();
  } else if (tableName === "schools") {
    renderSchoolsTable();
  }
}
window.handleTableSort = handleTableSort;

// Alert Notification helper
function showAlert(message, type = "success") {
  const alertContainer = document.getElementById("alert-container");
  if (!alertContainer) return;
  
  const alertEl = document.createElement("div");
  alertEl.className = `badge badge-${type}`;
  alertEl.style.padding = "0.75rem 1.25rem";
  alertEl.style.fontSize = "0.9rem";
  alertEl.style.borderRadius = "var(--radius-sm)";
  alertEl.style.display = "flex";
  alertEl.style.alignItems = "center";
  alertEl.style.gap = "0.5rem";
  alertEl.style.boxShadow = "var(--shadow-md)";
  alertEl.style.border = "1px solid var(--border)";
  
  let icon = "check-circle";
  if (type === "danger") icon = "alert-triangle";
  if (type === "warning") icon = "info";
  
  alertEl.innerHTML = `<i data-lucide="${icon}"></i> <span>${message}</span>`;
  
  alertContainer.appendChild(alertEl);
  if (window.lucide) window.lucide.createIcons();
  
  setTimeout(() => {
    alertEl.style.opacity = "0";
    alertEl.style.transition = "opacity 0.5s ease";
    setTimeout(() => alertEl.remove(), 500);
  }, 3000);
}

// Check auth and route appropriately
function checkAuth() {
  const publicRoutes = ["#login", "#signup"];
  if (!currentUser && !publicRoutes.includes(currentHash)) {
    window.location.hash = "#login";
    return false;
  }
  if (currentUser && publicRoutes.includes(currentHash)) {
    if (currentUser.role === "Admin") {
      window.location.hash = "#admin-dashboard";
    } else {
      window.location.hash = "#teacher-dashboard";
    }
    return false;
  }
  
  // Protect routes based on role
  if (currentUser) {
    if (currentUser.role === "Admin" && currentHash.startsWith("#teacher")) {
      window.location.hash = "#admin-dashboard";
      return false;
    }
    if (currentUser.role === "Teacher" && currentHash.startsWith("#admin")) {
      window.location.hash = "#teacher-dashboard";
      return false;
    }
  }
  return true;
}

// Router Event Listener
function initRouter() {
  window.addEventListener("hashchange", () => {
    currentHash = window.location.hash || "#login";
    if (checkAuth()) {
      renderApp();
    }
  });
  
  // Initial run
  if (checkAuth()) {
    renderApp();
  }
}

// Main Render router
function renderApp() {
  const appContainer = document.getElementById("app");
  if (!appContainer) return;
  
  if (currentHash === "#login") {
    appContainer.innerHTML = getLoginTemplate();
    bindLoginEvents();
  } else if (currentHash === "#signup") {
    appContainer.innerHTML = getSignupTemplate();
    bindSignupEvents();
  } else {
    // Authenticated layout
    appContainer.innerHTML = `
      <div class="dashboard-container">
        ${getSidebarTemplate()}
        <div class="main-wrapper">
          ${getTopbarTemplate()}
          <div class="content-body" id="content-area"></div>
        </div>
      </div>
      <div id="modal-container"></div>
      <div id="alert-container" style="position: fixed; bottom: 2rem; right: 2rem; z-index: 1100; display: flex; flex-direction: column; gap: 0.5rem;"></div>
    `;
    renderContentArea();
    bindDashboardLayoutEvents();
  }
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
  // Initialize floating scrollbars
  setTimeout(initFloatingScrollbars, 100);
}

// Renders the specific page into the content area
function renderContentArea() {
  const contentArea = document.getElementById("content-area");
  if (!contentArea) return;
  
  switch (currentHash) {
    case "#admin-dashboard":
      contentArea.innerHTML = getAdminDashboardTemplate();
      renderAdminCharts();
      break;
    case "#admin-students":
    case "#teacher-students":
      contentArea.innerHTML = getStudentsPageTemplate();
      bindStudentsPageEvents();
      break;
    case "#admin-teachers":
      contentArea.innerHTML = getTeachersPageTemplate();
      bindTeachersPageEvents();
      break;
    case "#admin-schools":
      contentArea.innerHTML = getSchoolsPageTemplate();
      bindSchoolsPageEvents();
      break;
    case "#admin-enroll":
    case "#teacher-enroll":
      contentArea.innerHTML = getEnrollStudentTemplate();
      bindEnrollStudentEvents();
      break;
    case "#admin-profile":
    case "#teacher-profile":
      contentArea.innerHTML = getProfileTemplate();
      bindProfileEvents();
      break;
    case "#teacher-dashboard":
      contentArea.innerHTML = getTeacherDashboardTemplate();
      break;
    case "#teacher-attendance":
      contentArea.innerHTML = getAttendanceTemplate();
      bindAttendanceEvents();
      break;
    case "#teacher-promotion":
      contentArea.innerHTML = getPromotionPageTemplate();
      bindPromotionEvents();
      break;
    default:
      contentArea.innerHTML = "<h2>Page Not Found</h2>";
  }
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// 2. Authentication View Bindings
function getLoginTemplate() {
  return `
    <div class="auth-wrapper">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-logo">
            <i data-lucide="graduation-cap"></i>
          </div>
          <h1 class="auth-title">School Info System</h1>
          <p class="auth-subtitle">Log in to manage your school database</p>
        </div>
        
        <form id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-email">Email Address</label>
            <input type="email" id="login-email" class="form-control" placeholder="admin@nef.gov.pk" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="login-password">Password</label>
            <input type="password" id="login-password" class="form-control" placeholder="••••••••" required>
          </div>
          <button type="submit" class="btn btn-primary btn-block">
            <i data-lucide="log-in"></i> Log In
          </button>
        </form>
        
        <div class="auth-divider">
          <span>or</span>
        </div>
        
        <div class="auth-footer">
          Don't have an account? <a href="#signup" class="auth-link">Sign Up</a><br>
          <a href="#" id="forgot-password" class="auth-link" style="margin-top: 0.5rem; display: inline-block; font-size: 0.8rem;">Forgot Password?</a>
        </div>
      </div>
    </div>
  `;
}

function bindLoginEvents() {
  const form = document.getElementById("login-form");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    
    const users = window.db.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    
    if (user) {
      currentUser = user;
      localStorage.setItem("nef_current_user", JSON.stringify(user));
      if (user.role === "Admin") {
        window.location.hash = "#admin-dashboard";
      } else {
        window.location.hash = "#teacher-dashboard";
      }
    } else {
      alert("Invalid email or password. Try 'admin@nef.gov.pk' / 'password123' or 'amara@nef.gov.pk' / 'password123'");
    }
  });
  
  const forgotBtn = document.getElementById("forgot-password");
  if (forgotBtn) {
    forgotBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Forgot Password functionality: Contact Organization Admin to reset passwords. Mock passwords for defaults: 'password123'.");
    });
  }
}

function getSignupTemplate() {
  const schools = window.db.getSchools();
  return `
    <div class="auth-wrapper">
      <div class="auth-card" id="signup-card" style="transition: max-width 0.3s ease;">
        <div class="auth-header">
          <div class="auth-logo">
            <i data-lucide="graduation-cap"></i>
          </div>
          <h1 class="auth-title">Create Account</h1>
          <p class="auth-subtitle">Register for the National Education Foundation portal</p>
        </div>
        
        <form id="signup-form">
          <h4 class="form-section-title" style="font-size: 0.95rem; margin-bottom: 0.75rem; border-left-width: 3px;">Account Information</h4>
          <div class="form-grid">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label" for="signup-name">Full Name</label>
              <input type="text" id="signup-name" class="form-control" placeholder="Zahid Mahmood" required>
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label" for="signup-email">Email Address</label>
              <input type="email" id="signup-email" class="form-control" placeholder="zahid@nef.gov.pk" required>
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label" for="signup-role">Role</label>
              <select id="signup-role" class="form-control" required>
                <option value="Admin">Admin</option>
                <option value="Teacher" selected>Teacher</option>
              </select>
            </div>
          </div>
          
          <!-- Teacher Enrollment Fields (Visible when Role is Teacher) -->
          <div id="teacher-enroll-fields" style="display: block;">
            <h4 class="form-section-title" style="font-size: 0.95rem; margin-bottom: 0.75rem; margin-top: 1rem; border-left-width: 3px;">Teacher Profile Enrollment</h4>
            
            <div class="form-grid">
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-cnic">CNIC (13 digits)</label>
                <input type="text" id="signup-cnic" class="form-control" placeholder="3740512345678" maxlength="13">
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-contact">Contact Number</label>
                <input type="text" id="signup-contact" class="form-control" placeholder="+92 333 1234567">
              </div>
              <div class="form-group" style="grid-column: span 2; margin-bottom: 1rem;">
                <label class="form-label" for="signup-school">School Assignment</label>
                <select id="signup-school" class="form-control">
                  ${schools.map(s => `<option value="${s.schoolCode}">${s.name}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-qualification">Qualification</label>
                <select id="signup-qualification" class="form-control">
                  <option value="Matric Science">Matric Science</option>
                  <option value="Matric Humanities">Matric Humanities</option>
                  <option value="Intermediate Science">Intermediate Science</option>
                  <option value="Intermediate Humanities">Intermediate Humanities</option>
                  <option value="14 years graduation">14 years graduation</option>
                  <option value="16 years masters in science" selected>16 years masters in science</option>
                  <option value="16 years masters in other subject">16 years masters in other subject</option>
                  <option value="MPhil">MPhil</option>
                  <option value="PhD">PhD</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-prof-qualification">Professional Qualification</label>
                <select id="signup-prof-qualification" class="form-control">
                  <option value="B.Ed" selected>B.Ed</option>
                  <option value="M.Ed">M.Ed</option>
                  <option value="Certificate in ECE">Certificate in ECE</option>
                  <option value="other teaching certification">other teaching certification</option>
                  <option value="None">None</option>
                </select>
              </div>
            </div>

            <div class="form-grid form-grid-3">
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-joining">Date of Joining</label>
                <input type="date" id="signup-joining" class="form-control">
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-training-date">Last Training Taken</label>
                <input type="date" id="signup-training-date" class="form-control">
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-training-count">Trainings Attended</label>
                <input type="number" id="signup-training-count" class="form-control" min="0" value="0">
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-android">Android Phone</label>
                <select id="signup-android" class="form-control">
                  <option value="Yes" selected>Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-internet">Internet Access</label>
                <select id="signup-internet" class="form-control">
                  <option value="Yes" selected>Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
            </div>

            <h4 class="form-section-title" style="font-size: 0.95rem; margin-bottom: 0.75rem; margin-top: 1rem; border-left-width: 3px;">Bank & Account Details</h4>
            <div class="form-grid form-grid-3">
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-bank">Bank Name</label>
                <input type="text" id="signup-bank" class="form-control" placeholder="Habib Bank Ltd">
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-acc">Account Number</label>
                <input type="text" id="signup-acc" class="form-control" placeholder="1234567890123">
              </div>
              <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="signup-iban">IBAN</label>
                <input type="text" id="signup-iban" class="form-control" placeholder="PK73HABB001234567890123">
              </div>
            </div>
          </div>
          
          <div class="form-row" style="margin-top: 1rem;">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label" for="signup-password">Password</label>
              <input type="password" id="signup-password" class="form-control" placeholder="••••••••" required>
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label" for="signup-confirm">Confirm Password</label>
              <input type="password" id="signup-confirm" class="form-control" placeholder="••••••••" required>
            </div>
          </div>
          
          <button type="submit" class="btn btn-primary btn-block" style="margin-top: 1.5rem;">
            <i data-lucide="user-plus"></i> Sign Up
          </button>
        </form>
        
        <div class="auth-divider">
          <span>or</span>
        </div>
        
        <div class="auth-footer">
          Already have an account? <a href="#login" class="auth-link">Log In</a>
        </div>
      </div>
    </div>
  `;
}

function bindSignupEvents() {
  const form = document.getElementById("signup-form");
  const roleSelect = document.getElementById("signup-role");
  const teacherFields = document.getElementById("teacher-enroll-fields");
  const card = document.getElementById("signup-card");
  
  function updateSignupUI() {
    if (!roleSelect || !teacherFields || !card) return;
    if (roleSelect.value === "Admin") {
      teacherFields.style.display = "none";
      card.style.maxWidth = "450px";
      // Toggle required off for teacher fields
      const inputs = teacherFields.querySelectorAll("input, select");
      inputs.forEach(el => el.removeAttribute("required"));
    } else {
      teacherFields.style.display = "block";
      card.style.maxWidth = "750px";
      // Toggle required on for essential teacher fields
      const requiredFields = ["signup-cnic", "signup-contact", "signup-bank", "signup-acc", "signup-iban", "signup-joining"];
      requiredFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.setAttribute("required", "true");
      });
    }
  }
  
  if (roleSelect) {
    roleSelect.addEventListener("change", updateSignupUI);
    // Trigger initial load setting
    setTimeout(updateSignupUI, 10);
  }
  
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("signup-name").value.trim();
      const email = document.getElementById("signup-email").value.trim();
      const role = document.getElementById("signup-role").value;
      const password = document.getElementById("signup-password").value;
      const confirm = document.getElementById("signup-confirm").value;
      
      if (password !== confirm) {
        alert("Passwords do not match!");
        return;
      }
      
      const users = window.db.getUsers();
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        alert("An account with this email already exists!");
        return;
      }
      
      let teacherId = null;
      if (role === "Teacher") {
        const teachers = window.db.getTeachers();
        const nextIdNum = teachers.length + 1;
        teacherId = `TCH-${String(nextIdNum).padStart(3, "0")}`;
        
        const newTeacher = {
          teacherId: teacherId,
          name: name,
          cnic: document.getElementById("signup-cnic").value.trim(),
          contactNo: document.getElementById("signup-contact").value.trim(),
          schoolId: document.getElementById("signup-school").value,
          qualification: document.getElementById("signup-qualification").value,
          professionalQualification: document.getElementById("signup-prof-qualification").value,
          dateOfJoining: document.getElementById("signup-joining").value || new Date().toISOString().split("T")[0],
          lastTrainingTaken: document.getElementById("signup-training-date").value,
          noOfTrainingsAttended: parseInt(document.getElementById("signup-training-count").value) || 0,
          employmentStatus: "Employed",
          androidPhone: document.getElementById("signup-android").value,
          internetAccess: document.getElementById("signup-internet").value,
          bankAccountNo: document.getElementById("signup-acc").value.trim(),
          bankName: document.getElementById("signup-bank").value.trim(),
          iban: document.getElementById("signup-iban").value.trim()
        };
        
        teachers.push(newTeacher);
        window.db.saveTeachers(teachers);
        
        // Auto increment total teachers in school
        const schools = window.db.getSchools();
        const schoolIdx = schools.findIndex(s => s.schoolCode === newTeacher.schoolId);
        if (schoolIdx !== -1) {
          schools[schoolIdx].totalTeachers = (schools[schoolIdx].totalTeachers || 0) + 1;
          window.db.saveSchools(schools);
        }
      }
      
      const newUser = { name, email, password, role, teacherId };
      users.push(newUser);
      window.db.saveUsers(users);
      
      currentUser = newUser;
      localStorage.setItem("nef_current_user", JSON.stringify(newUser));
      
      if (role === "Admin") {
        window.location.hash = "#admin-dashboard";
      } else {
        window.location.hash = "#teacher-dashboard";
      }
    });
  }
}

// 3. Authenticated Layout Sidebar & Topbar
function getSidebarTemplate() {
  if (!currentUser) return "";
  
  const isAdmin = currentUser.role === "Admin";
  const brand = `<div class="sidebar-brand">
    <div class="sidebar-logo"><i data-lucide="graduation-cap"></i></div>
    <span class="brand-text">NEF Portal</span>
  </div>`;
  
  let menuItems = "";
  if (isAdmin) {
    menuItems = `
      <li class="sidebar-item">
        <a href="#admin-dashboard" class="sidebar-link ${currentHash === "#admin-dashboard" ? "active" : ""}">
          <i data-lucide="layout-dashboard"></i> Dashboard
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#admin-students" class="sidebar-link ${currentHash === "#admin-students" ? "active" : ""}">
          <i data-lucide="users"></i> Students
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#admin-teachers" class="sidebar-link ${currentHash === "#admin-teachers" ? "active" : ""}">
          <i data-lucide="graduation-cap"></i> Teachers
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#admin-schools" class="sidebar-link ${currentHash === "#admin-schools" ? "active" : ""}">
          <i data-lucide="school"></i> Schools
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#admin-enroll" class="sidebar-link ${currentHash === "#admin-enroll" ? "active" : ""}">
          <i data-lucide="user-plus"></i> Enroll Student
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#admin-profile" class="sidebar-link ${currentHash === "#admin-profile" ? "active" : ""}">
          <i data-lucide="user"></i> Profile
        </a>
      </li>
    `;
  } else {
    menuItems = `
      <li class="sidebar-item">
        <a href="#teacher-dashboard" class="sidebar-link ${currentHash === "#teacher-dashboard" ? "active" : ""}">
          <i data-lucide="layout-dashboard"></i> Dashboard
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#teacher-students" class="sidebar-link ${currentHash === "#teacher-students" ? "active" : ""}">
          <i data-lucide="users"></i> My Students
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#teacher-attendance" class="sidebar-link ${currentHash === "#teacher-attendance" ? "active" : ""}">
          <i data-lucide="clipboard-check"></i> Attendance
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#teacher-promotion" class="sidebar-link ${currentHash === "#teacher-promotion" ? "active" : ""}">
          <i data-lucide="trending-up"></i> Student Promotion
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#teacher-enroll" class="sidebar-link ${currentHash === "#teacher-enroll" ? "active" : ""}">
          <i data-lucide="user-plus"></i> Enroll Student
        </a>
      </li>
      <li class="sidebar-item">
        <a href="#teacher-profile" class="sidebar-link ${currentHash === "#teacher-profile" ? "active" : ""}">
          <i data-lucide="user"></i> Profile
        </a>
      </li>
    `;
  }
  
  menuItems += `
    <li class="sidebar-item" style="margin-top: 2rem;">
      <a href="#" id="logout-btn" class="sidebar-link" style="color: var(--danger);">
        <i data-lucide="log-out" style="color: var(--danger);"></i> Logout
      </a>
    </li>
  `;
  
  const initials = currentUser.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
  const userFooter = `
    <div class="sidebar-user">
      <div class="sidebar-avatar">${initials}</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${currentUser.name}</div>
        <div class="sidebar-user-role">${currentUser.role}</div>
      </div>
    </div>
  `;
  
  return `
    <aside class="sidebar" id="sidebar">
      ${brand}
      <ul class="sidebar-menu">
        ${menuItems}
      </ul>
      ${userFooter}
    </aside>
  `;
}

function getTopbarTemplate() {
  if (!currentUser) return "";
  
  let pageTitle = "Dashboard";
  if (currentHash.includes("students")) pageTitle = currentUser.role === "Admin" ? "Students Database" : "My Students";
  else if (currentHash.includes("teachers")) pageTitle = "Teachers Database";
  else if (currentHash.includes("schools")) pageTitle = "Schools Database";
  else if (currentHash.includes("enroll")) pageTitle = "Enroll New Student";
  else if (currentHash.includes("profile")) pageTitle = "My Profile";
  else if (currentHash.includes("attendance")) pageTitle = "Mark Student Attendance";
  else if (currentHash.includes("promotion")) pageTitle = "Student Promotion";
  
  return `
    <header class="topbar">
      <div class="topbar-left">
        <button class="menu-toggle" id="menu-toggle"><i data-lucide="menu"></i></button>
        <h2 class="page-title">${pageTitle}</h2>
      </div>
      <div class="topbar-right">
        <div class="topbar-user" onclick="window.location.hash='${currentUser.role === 'Admin' ? '#admin-profile' : '#teacher-profile'}'">
          <div class="topbar-user-info">
            <div class="topbar-user-name">${currentUser.name}</div>
            <div class="topbar-user-role">${currentUser.role} Portal</div>
          </div>
          <div class="sidebar-avatar" style="width: 36px; height: 36px; font-size: 0.9rem;">
            ${currentUser.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  `;
}

function bindDashboardLayoutEvents() {
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      currentUser = null;
      localStorage.removeItem("nef_current_user");
      window.location.hash = "#login";
    });
  }
  
  const toggle = document.getElementById("menu-toggle");
  const sidebar = document.getElementById("sidebar");
  if (toggle && sidebar) {
    toggle.addEventListener("click", () => {
      sidebar.classList.toggle("active");
    });
  }
}

// 4. ADMIN DASHBOARD TEMPLATE & LOGIC
function getAdminDashboardTemplate() {
  const students = window.db.getStudents();
  const teachers = window.db.getTeachers();
  const schools = window.db.getSchools();
  
  const totalStudents = students.length;
  const totalTeachers = teachers.length;
  const totalSchools = schools.length;
  const functionalSchools = schools.filter(s => s.schoolStatus.toLowerCase() === "functional").length;
  const nonFunctionalSchools = totalSchools - functionalSchools;
  
  // Get recent admissions (past 5 admissions based on admission date desc)
  const recentAdmissions = [...students]
    .sort((a, b) => new Date(b.dateOfAdmission) - new Date(a.dateOfAdmission))
    .slice(0, 5);
    
  return `
    <!-- Summary Cards -->
    <div class="widgets-grid">
      <!-- 1. Total Schools -->
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Total Schools</span>
          <span class="widget-value">${totalSchools}</span>
        </div>
        <div class="widget-icon widget-icon-blue"><i data-lucide="school"></i></div>
      </div>
      <!-- 2. Total Teachers -->
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Total Teachers</span>
          <span class="widget-value">${totalTeachers}</span>
        </div>
        <div class="widget-icon widget-icon-blue"><i data-lucide="graduation-cap"></i></div>
      </div>
      <!-- 3. Total Students -->
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Total Students</span>
          <span class="widget-value">${totalStudents}</span>
        </div>
        <div class="widget-icon widget-icon-blue"><i data-lucide="users"></i></div>
      </div>
      <!-- 4. Functional Schools -->
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Functional Schools</span>
          <span class="widget-value" style="color: var(--success);">${functionalSchools}</span>
        </div>
        <div class="widget-icon widget-icon-emerald"><i data-lucide="check-circle"></i></div>
      </div>
      <!-- 5. Non-Functional Schools -->
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Non-Functional Schools</span>
          <span class="widget-value" style="color: var(--danger);">${nonFunctionalSchools}</span>
        </div>
        <div class="widget-icon widget-icon-rose"><i data-lucide="alert-triangle"></i></div>
      </div>
    </div>
    
    <!-- Distribution Charts Section (Minimal) -->
    <h3 style="margin-bottom: 1rem; color: var(--primary); font-size: 1.1rem; font-weight: 600;">Analytical Distributions</h3>
    <div class="charts-grid">
      <!-- 1. Gender Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="pie-chart"></i> Student Gender Distribution</div>
        <div class="chart-body" id="chart-gender"></div>
      </div>
      
      <!-- 2. Disability Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="bar-chart-2"></i> Disability Distribution</div>
        <div class="chart-body" id="chart-disability"></div>
      </div>
      
      <!-- 3. Orphan Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="bar-chart-2"></i> Orphan Distribution</div>
        <div class="chart-body" id="chart-orphan"></div>
      </div>
      
      <!-- 4. Refugee Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="bar-chart-2"></i> Refugee Distribution</div>
        <div class="chart-body" id="chart-refugee"></div>
      </div>
      
      <!-- 5. Citizenship Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="pie-chart"></i> Citizenship Distribution</div>
        <div class="chart-body" id="chart-citizenship"></div>
      </div>
      
      <!-- 6. Residency Status Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="bar-chart-2"></i> Residency Status Distribution</div>
        <div class="chart-body" id="chart-residency"></div>
      </div>
      
      <!-- 7. School Level Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="bar-chart-2"></i> School Level Distribution</div>
        <div class="chart-body" id="chart-school-level"></div>
      </div>
      
      <!-- 8. School Gender Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="pie-chart"></i> School Gender Distribution</div>
        <div class="chart-body" id="chart-school-gender"></div>
      </div>
      
      <!-- 9. School Type Distribution -->
      <div class="chart-card">
        <div class="chart-title"><i data-lucide="bar-chart-2"></i> School Type Distribution</div>
        <div class="chart-body" id="chart-school-type"></div>
      </div>
    </div>
    
    <!-- Recent admissions table -->
    <div class="section-card">
      <div class="section-header">
        <h3 class="section-title">Recent Student Admissions</h3>
        <button class="btn btn-secondary" onclick="window.location.hash='#admin-students'">
          <i data-lucide="eye"></i> View All Students
        </button>
      </div>
      <div class="table-responsive">
        <table class="table-custom">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>School</th>
              <th>Teacher</th>
              <th>Admission Date</th>
            </tr>
          </thead>
          <tbody>
            ${recentAdmissions.map(student => {
              const teacher = teachers.find(t => t.teacherId === student.teacherId);
              return `
                <tr>
                  <td><strong>${student.studentId}</strong></td>
                  <td>${student.name}</td>
                  <td>${student.schoolName}</td>
                  <td>${teacher ? teacher.name : "Unassigned"}</td>
                  <td>${student.dateOfAdmission}</td>
                </tr>
              `;
            }).join("")}
            ${recentAdmissions.length === 0 ? "<tr><td colspan='5' style='text-align:center;'>No admissions recorded.</td></tr>" : ""}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// Visual Chart Render Helper (renders progress bars or clean visuals)
function renderBarListChart(elementId, items) {
  const container = document.getElementById(elementId);
  if (!container) return;
  
  // items: array of { name: 'Male', count: 12, fillClass: 'fill-blue' }
  const total = items.reduce((acc, item) => acc + item.count, 0);
  
  let html = `<div class="bar-list">`;
  items.forEach(item => {
    const percentage = total > 0 ? ((item.count / total) * 100).toFixed(0) : 0;
    html += `
      <div class="bar-item">
        <div class="bar-labels">
          <span class="bar-name">${item.name}</span>
          <span class="bar-value-text">${item.count} (${percentage}%)</span>
        </div>
        <div class="bar-container">
          <div class="bar-fill ${item.fillClass}" style="width: ${percentage}%"></div>
        </div>
      </div>
    `;
  });
  html += `</div>`;
  container.innerHTML = html;
}

function renderAdminCharts() {
  const students = window.db.getStudents();
  const schools = window.db.getSchools();
  
  // 1. Gender Distribution
  const maleStudents = students.filter(s => s.gender.toLowerCase() === "male").length;
  const femaleStudents = students.filter(s => s.gender.toLowerCase() === "female").length;
  renderBarListChart("chart-gender", [
    { name: "Male", count: maleStudents, fillClass: "fill-blue" },
    { name: "Female", count: femaleStudents, fillClass: "fill-rose" }
  ]);
  
  // 2. Disability Distribution
  const withDisability = students.filter(s => s.disability.toLowerCase() === "yes").length;
  const withoutDisability = students.length - withDisability;
  renderBarListChart("chart-disability", [
    { name: "Students without Disability", count: withoutDisability, fillClass: "fill-blue" },
    { name: "Students with Disability", count: withDisability, fillClass: "fill-rose" }
  ]);
  
  // 3. Orphan Distribution
  const orphans = students.filter(s => s.orphan.toLowerCase() === "yes").length;
  const nonOrphans = students.length - orphans;
  renderBarListChart("chart-orphan", [
    { name: "Non-Orphan", count: nonOrphans, fillClass: "fill-blue" },
    { name: "Orphan Students", count: orphans, fillClass: "fill-amber" }
  ]);
  
  // 4. Refugee Distribution
  const refugees = students.filter(s => s.refugee.toLowerCase() === "yes").length;
  const nonRefugees = students.length - refugees;
  renderBarListChart("chart-refugee", [
    { name: "Non-Refugee", count: nonRefugees, fillClass: "fill-blue" },
    { name: "Refugee Students", count: refugees, fillClass: "fill-purple" }
  ]);
  
  // 5. Citizenship Distribution
  const citizens = students.filter(s => s.citizenship.toLowerCase() === "pakistani").length;
  const refugeeCitizens = students.filter(s => s.citizenship.toLowerCase() === "refugee").length;
  renderBarListChart("chart-citizenship", [
    { name: "Pakistani", count: citizens, fillClass: "fill-emerald" },
    { name: "Refugee", count: refugeeCitizens, fillClass: "fill-purple" }
  ]);
  
  // 6. Residency Status Distribution
  const permanent = students.filter(s => s.residencyStatus.toLowerCase() === "permanent").length;
  const temporary = students.filter(s => s.residencyStatus.toLowerCase() === "temporary").length;
  renderBarListChart("chart-residency", [
    { name: "Permanent", count: permanent, fillClass: "fill-blue" },
    { name: "Temporary", count: temporary, fillClass: "fill-amber" }
  ]);
  
  // 7. School Level Distribution
  const primaryLvl = schools.filter(s => s.schoolLevel.toLowerCase() === "primary").length;
  const middleLvl = schools.filter(s => s.schoolLevel.toLowerCase() === "middle").length;
  const secondaryLvl = schools.filter(s => s.schoolLevel.toLowerCase() === "secondary").length;
  renderBarListChart("chart-school-level", [
    { name: "Primary", count: primaryLvl, fillClass: "fill-blue" },
    { name: "Middle", count: middleLvl, fillClass: "fill-indigo" },
    { name: "Secondary", count: secondaryLvl, fillClass: "fill-emerald" }
  ]);
  
  // 8. School Gender Distribution
  const coEd = schools.filter(s => s.schoolGender.toLowerCase() === "co-education").length;
  const maleSch = schools.filter(s => s.schoolGender.toLowerCase() === "male").length;
  const femaleSch = schools.filter(s => s.schoolGender.toLowerCase() === "female").length;
  renderBarListChart("chart-school-gender", [
    { name: "Co-Education", count: coEd, fillClass: "fill-blue" },
    { name: "Female Only", count: femaleSch, fillClass: "fill-rose" },
    { name: "Male Only", count: maleSch, fillClass: "fill-indigo" }
  ]);
  
  // 9. School Type Distribution
  const types = {};
  schools.forEach(s => {
    types[s.schoolType] = (types[s.schoolType] || 0) + 1;
  });
  const typeItems = Object.keys(types).map((type, index) => {
    const classes = ["fill-blue", "fill-emerald", "fill-purple", "fill-amber", "fill-rose"];
    return { name: type, count: types[type], fillClass: classes[index % classes.length] };
  });
  renderBarListChart("chart-school-type", typeItems);
}

// 5. STUDENTS PAGE LISTING, SEARCH, FILTERS, PAGINATION & ACTIONS
function getFilteredStudentsList() {
  const state = tableStates.students;
  let students = window.db.getStudents();
  const teachers = window.db.getTeachers();
  const schools = window.db.getSchools();
  const guardians = window.db.getGuardians();
  
  // Map virtual fields for easy sorting (guardianContact and teacherName)
  students = students.map(s => {
    const g = guardians.find(grd => grd.guardianId === s.guardianId) || {};
    const t = teachers.find(tch => tch.teacherId === s.teacherId) || {};
    return {
      ...s,
      guardianContact: g.contactNo || "N/A",
      teacherName: t.name || "Unassigned"
    };
  });
  
  // Filter for logged-in teacher's school if teacher panel
  if (currentUser.role === "Teacher") {
    const activeTeacher = teachers.find(t => t.teacherId === currentUser.teacherId);
    if (activeTeacher) {
      const school = schools.find(s => s.schoolCode === activeTeacher.schoolId);
      if (school) {
        students = students.filter(s => s.schoolName === school.name);
      } else {
        students = [];
      }
    } else {
      students = [];
    }
  }
  
  // Apply Search Filter (Student ID, Name, B-form, Guardian Details)
  if (state.search) {
    const q = state.search.toLowerCase();
    students = students.filter(s => {
      const g = guardians.find(grd => grd.guardianId === s.guardianId) || {};
      return s.studentId.toLowerCase().includes(q) || 
             s.name.toLowerCase().includes(q) || 
             s.bFormNumber.includes(q) ||
             (g.name && g.name.toLowerCase().includes(q)) ||
             (g.contactNo && g.contactNo.includes(q));
    });
  }
  
  // Apply Advanced Filters (Admins only)
  if (currentUser.role === "Admin") {
    const adv = state.advanced;
    
    // 1. School
    if (adv.school !== "all") {
      students = students.filter(s => s.schoolName === adv.school);
    }
    // 2. Teacher
    if (adv.teacherId !== "all") {
      students = students.filter(s => s.teacherId === adv.teacherId);
    }
    // 3. Grade
    if (adv.grade !== "all") {
      students = students.filter(s => s.class === adv.grade);
    }
    // 4. Gender
    if (adv.gender !== "all") {
      students = students.filter(s => s.gender === adv.gender);
    }
    // 5. Disability
    if (adv.disability !== "all") {
      if (adv.disability === "yes") {
        students = students.filter(s => s.disability === "Yes");
      } else {
        students = students.filter(s => s.disability === "No");
      }
    }
    // 6. Result
    if (adv.result !== "all") {
      students = students.filter(s => s.result === adv.result);
    }
    // 7. Enrollment Status
    if (adv.enrollmentStatus !== "all") {
      if (adv.enrollmentStatus === "enrolled") {
        students = students.filter(s => !s.passOutDate);
      } else if (adv.enrollmentStatus === "graduated") {
        students = students.filter(s => s.passOutDate && s.result === "Pass");
      } else if (adv.enrollmentStatus === "dropout") {
        students = students.filter(s => s.result === "Dropout");
      }
    }
    // 8. Admission Year
    if (adv.admissionYear !== "all") {
      students = students.filter(s => s.dateOfAdmission && new Date(s.dateOfAdmission).getFullYear() == adv.admissionYear);
    }
    // 9. Graduation Year
    if (adv.graduationYear !== "all") {
      students = students.filter(s => s.passOutDate && new Date(s.passOutDate).getFullYear() == adv.graduationYear);
    }
    // 10. Age Range
    if (adv.ageRange !== "all") {
      if (adv.ageRange === "4-6") {
        students = students.filter(s => s.age >= 4 && s.age <= 6);
      } else if (adv.ageRange === "7-9") {
        students = students.filter(s => s.age >= 7 && s.age <= 9);
      } else if (adv.ageRange === "10-12") {
        students = students.filter(s => s.age >= 10 && s.age <= 12);
      } else if (adv.ageRange === "13+") {
        students = students.filter(s => s.age >= 13);
      }
    }
    // 11. Orphan
    if (adv.orphan !== "all") {
      students = students.filter(s => s.orphan === adv.orphan);
    }
    // 12. Refugee
    if (adv.refugee !== "all") {
      students = students.filter(s => s.refugee === adv.refugee);
    }
    // 13. Citizenship
    if (adv.citizenship !== "all") {
      students = students.filter(s => s.citizenship === adv.citizenship);
    }
    // 14. Residency
    if (adv.residency !== "all") {
      students = students.filter(s => s.residencyStatus === adv.residency);
    }
    // 15. Mother Tongue
    if (adv.motherTongue !== "all") {
      students = students.filter(s => s.motherTongue === adv.motherTongue);
    }
    // 16. Speak Urdu
    if (adv.speakUrdu !== "all") {
      students = students.filter(s => s.canUnderstandUrdu === adv.speakUrdu);
    }
    // 17. Child Labor
    if (adv.childLabor !== "all") {
      if (adv.childLabor === "yes") {
        students = students.filter(s => s.childInLabor && s.childInLabor !== "None");
      } else {
        students = students.filter(s => !s.childInLabor || s.childInLabor === "None");
      }
    }
    // 18. House Ownership
    if (adv.house !== "all") {
      students = students.filter(s => s.house === adv.house);
    }
  }
  
  // Sort Dataset
  students = sortDataset(students, state.sortBy, state.sortOrder);
  return students;
}

function getStudentsPageTemplate() {
  const state = tableStates.students;
  const schools = window.db.getSchools();
  const teachers = window.db.getTeachers();
  const students = window.db.getStudents();
  const isAdmin = currentUser.role === "Admin";
  
  const pageTitle = isAdmin ? "Students Database" : "Students Registry";
  const enrollHash = isAdmin ? "#admin-enroll" : "#teacher-enroll";
  
  const exportDropdownHTML = `
    <div class="dropdown" style="position: relative; display: inline-block;">
      <button class="btn btn-secondary" id="btn-export-students" style="display: flex; align-items: center; gap: 0.5rem; height: 38px;">
        <i data-lucide="download"></i> Export <i data-lucide="chevron-down" style="width: 14px; height: 14px;"></i>
      </button>
      <div class="dropdown-menu" id="export-dropdown-menu" style="position: absolute; right: 0; top: 100%; margin-top: 5px; background: white; border: 1px solid var(--border); border-radius: var(--radius-sm); box-shadow: var(--shadow-md); z-index: 100; display: none; min-width: 150px;">
        <a href="#" class="dropdown-item" onclick="exportFilteredStudents('csv'); return false;" style="display: block; padding: 0.5rem 1rem; color: var(--text-primary); text-decoration: none; font-size: 0.85rem;">Export as CSV</a>
        <a href="#" class="dropdown-item" onclick="exportFilteredStudents('xls'); return false;" style="display: block; padding: 0.5rem 1rem; color: var(--text-primary); text-decoration: none; font-size: 0.85rem; border-top: 1px solid #f1f5f9;">Export as Excel</a>
      </div>
    </div>
  `;
  
  if (!isAdmin) {
    // Teacher view: simple search bar, no advanced filter panel
    return `
      <div class="section-card">
        <div class="section-header">
          <h3 class="section-title">${pageTitle}</h3>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            ${exportDropdownHTML}
            <button class="btn btn-primary" onclick="window.location.hash='${enrollHash}'" style="height: 38px;">
              <i data-lucide="user-plus"></i> Enroll Student
            </button>
          </div>
        </div>
        
        <!-- Actions bar -->
        <div class="actions-bar" style="justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
          <div class="search-input-wrapper" style="max-width: 350px; flex: 1;">
            <i data-lucide="search"></i>
            <input type="text" id="students-search" class="search-input" placeholder="Search ID, Name, B-Form..." value="${state.search}">
          </div>
          <div style="display: flex; align-items: center; gap: 1rem;">
            <span class="filter-summary-info" id="students-filter-summary">Showing 0 of 0 students</span>
            ${getLimitSelectorHTML("students")}
          </div>
        </div>
        
        <div class="table-responsive">
          <table class="table-custom" id="students-table">
            <thead>
              <tr>
                ${getHeaderHTML("students", "studentId", "Student ID")}
                ${getHeaderHTML("students", "name", "Name")}
                ${getHeaderHTML("students", "schoolName", "School")}
                ${getHeaderHTML("students", "class", "Class")}
                ${getHeaderHTML("students", "teacherName", "Teacher")}
                ${getHeaderHTML("students", "gender", "Gender")}
                ${getHeaderHTML("students", "disability", "Disability")}
                ${getHeaderHTML("students", "guardianContact", "Guardian Contact")}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="students-table-body">
              <!-- Dynamic students content -->
            </tbody>
          </table>
        </div>
        <div id="students-pagination" class="table-pagination"></div>
      </div>
    `;
  }
  
  // Admin view: advanced filter panel
  const uniqueMotherTongues = [...new Set(students.map(s => s.motherTongue).filter(Boolean))].sort();
  const uniqueAdmissionYears = [...new Set(students.map(s => s.dateOfAdmission ? new Date(s.dateOfAdmission).getFullYear() : null).filter(Boolean))].sort((a, b) => b - a);
  const uniqueGraduationYears = [...new Set(students.map(s => s.passOutDate ? new Date(s.passOutDate).getFullYear() : null).filter(Boolean))].sort((a, b) => b - a);
  
  const isPanelActive = state.showFiltersPanel ? "active" : "";
  const panelDisplayStyle = state.showFiltersPanel ? "grid" : "none";
  
  // Count active filters
  let activeFiltersCount = 0;
  Object.keys(state.advanced).forEach(k => {
    if (state.advanced[k] !== "all") activeFiltersCount++;
  });
  
  const filterBtnLabel = activeFiltersCount > 0 ? "Filters (" + activeFiltersCount + ")" : "Advanced Filters";
  
  return `
    <div class="section-card">
      <div class="section-header">
        <h3 class="section-title">${pageTitle}</h3>
        <div style="display: flex; gap: 0.5rem; align-items: center;">
          ${exportDropdownHTML}
          <button class="btn btn-primary" onclick="window.location.hash='${enrollHash}'" style="height: 38px;">
            <i data-lucide="user-plus"></i> Enroll Student
          </button>
        </div>
      </div>
      
      <!-- Search, Toggle Panel and limit selector -->
      <div class="actions-bar" style="gap: 1rem; align-items: center; justify-content: space-between; flex-wrap: wrap;">
        <div class="search-input-wrapper" style="flex: 1; min-width: 250px;">
          <i data-lucide="search"></i>
          <input type="text" id="students-search" class="search-input" placeholder="Search Student Name, ID, B-Form, Guardian Details..." value="${state.search}">
        </div>
        
        <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
          <button type="button" class="btn-filter-toggle ${isPanelActive}" id="btn-toggle-filters">
            <i data-lucide="sliders"></i> ${filterBtnLabel}
          </button>
          
          <span class="filter-summary-info" id="students-filter-summary">Showing 0 of 0 students</span>
          
          ${getLimitSelectorHTML("students")}
        </div>
      </div>
      
      <!-- Collapsible Advanced Filters Grid -->
      <div class="advanced-filters-panel" id="students-filters-panel" style="display: ${panelDisplayStyle};">
        
        <div class="form-group">
          <label class="form-label">School</label>
          <select id="flt-school" class="form-control-sm">
            <option value="all">All Schools</option>
            ${schools.map(s => `<option value="${s.name}" ${state.advanced.school === s.name ? "selected" : ""}>${s.name}</option>`).join("")}
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Assigned Teacher</label>
          <select id="flt-teacher" class="form-control-sm">
            <option value="all">All Teachers</option>
            ${teachers.map(t => `<option value="${t.teacherId}" ${state.advanced.teacherId === t.teacherId ? "selected" : ""}>${t.name}</option>`).join("")}
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Grade/Class</label>
          <select id="flt-grade" class="form-control-sm">
            <option value="all" ${state.advanced.grade === "all" ? "selected" : ""}>All Grades</option>
            <option value="Prep" ${state.advanced.grade === "Prep" ? "selected" : ""}>Prep</option>
            <option value="Grade 1" ${state.advanced.grade === "Grade 1" ? "selected" : ""}>Grade 1</option>
            <option value="Grade 2" ${state.advanced.grade === "Grade 2" ? "selected" : ""}>Grade 2</option>
            <option value="Grade 3" ${state.advanced.grade === "Grade 3" ? "selected" : ""}>Grade 3</option>
            <option value="Grade 4" ${state.advanced.grade === "Grade 4" ? "selected" : ""}>Grade 4</option>
            <option value="Grade 5" ${state.advanced.grade === "Grade 5" ? "selected" : ""}>Grade 5</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Gender</label>
          <select id="flt-gender" class="form-control-sm">
            <option value="all" ${state.advanced.gender === "all" ? "selected" : ""}>All</option>
            <option value="Male" ${state.advanced.gender === "Male" ? "selected" : ""}>Male</option>
            <option value="Female" ${state.advanced.gender === "Female" ? "selected" : ""}>Female</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Disability Status</label>
          <select id="flt-disability" class="form-control-sm">
            <option value="all" ${state.advanced.disability === "all" ? "selected" : ""}>All Students</option>
            <option value="yes" ${state.advanced.disability === "yes" ? "selected" : ""}>Has Disability</option>
            <option value="no" ${state.advanced.disability === "no" ? "selected" : ""}>No Disability</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Result</label>
          <select id="flt-result" class="form-control-sm">
            <option value="all" ${state.advanced.result === "all" ? "selected" : ""}>All</option>
            <option value="Pass" ${state.advanced.result === "Pass" ? "selected" : ""}>Pass</option>
            <option value="Fail" ${state.advanced.result === "Fail" ? "selected" : ""}>Fail</option>
            <option value="Dropout" ${state.advanced.result === "Dropout" ? "selected" : ""}>Dropout</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Enrollment Status</label>
          <select id="flt-enroll-status" class="form-control-sm">
            <option value="all" ${state.advanced.enrollmentStatus === "all" ? "selected" : ""}>All</option>
            <option value="enrolled" ${state.advanced.enrollmentStatus === "enrolled" ? "selected" : ""}>Currently Enrolled</option>
            <option value="graduated" ${state.advanced.enrollmentStatus === "graduated" ? "selected" : ""}>Graduated</option>
            <option value="dropout" ${state.advanced.enrollmentStatus === "dropout" ? "selected" : ""}>Dropped Out</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Admission Year</label>
          <select id="flt-admission-year" class="form-control-sm">
            <option value="all">All Years</option>
            ${uniqueAdmissionYears.map(yr => `<option value="${yr}" ${state.advanced.admissionYear == yr ? "selected" : ""}>${yr}</option>`).join("")}
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Graduation Year</label>
          <select id="flt-graduation-year" class="form-control-sm">
            <option value="all">All Years</option>
            ${uniqueGraduationYears.map(yr => `<option value="${yr}" ${state.advanced.graduationYear == yr ? "selected" : ""}>	ext{${yr}}</option>`).join("")}
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Age Range</label>
          <select id="flt-age-range" class="form-control-sm">
            <option value="all" ${state.advanced.ageRange === "all" ? "selected" : ""}>All</option>
            <option value="4-6" ${state.advanced.ageRange === "4-6" ? "selected" : ""}>4–6 Years</option>
            <option value="7-9" ${state.advanced.ageRange === "7-9" ? "selected" : ""}>7–9 Years</option>
            <option value="10-12" ${state.advanced.ageRange === "10-12" ? "selected" : ""}>10–12 Years</option>
            <option value="13+" ${state.advanced.ageRange === "13+" ? "selected" : ""}>13+ Years</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Orphan Status</label>
          <select id="flt-orphan" class="form-control-sm">
            <option value="all" ${state.advanced.orphan === "all" ? "selected" : ""}>All</option>
            <option value="Yes" ${state.advanced.orphan === "Yes" ? "selected" : ""}>Orphan</option>
            <option value="No" ${state.advanced.orphan === "No" ? "selected" : ""}>Not Orphan</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Refugee Status</label>
          <select id="flt-refugee" class="form-control-sm">
            <option value="all" ${state.advanced.refugee === "all" ? "selected" : ""}>All</option>
            <option value="Yes" ${state.advanced.refugee === "Yes" ? "selected" : ""}>Refugee</option>
            <option value="No" ${state.advanced.refugee === "No" ? "selected" : ""}>Not Refugee</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Citizenship</label>
          <select id="flt-citizenship" class="form-control-sm">
            <option value="all" ${state.advanced.citizenship === "all" ? "selected" : ""}>All</option>
            <option value="Pakistani" ${state.advanced.citizenship === "Pakistani" ? "selected" : ""}>Pakistani</option>
            <option value="Refugee" ${state.advanced.citizenship === "Refugee" ? "selected" : ""}>Refugee</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Residency Status</label>
          <select id="flt-residency" class="form-control-sm">
            <option value="all" ${state.advanced.residency === "all" ? "selected" : ""}>All</option>
            <option value="Permanent" ${state.advanced.residency === "Permanent" ? "selected" : ""}>Permanent</option>
            <option value="Temporary" ${state.advanced.residency === "Temporary" ? "selected" : ""}>Temporary</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Mother Tongue</label>
          <select id="flt-tongue" class="form-control-sm">
            <option value="all">All</option>
            ${uniqueMotherTongues.map(mt => `<option value="${mt}" ${state.advanced.motherTongue === mt ? "selected" : ""}>	ext{\ ${mt}}</option>`).join("")}
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Can Speak Urdu</label>
          <select id="flt-speak-urdu" class="form-control-sm">
            <option value="all" ${state.advanced.speakUrdu === "all" ? "selected" : ""}>All</option>
            <option value="Yes" ${state.advanced.speakUrdu === "Yes" ? "selected" : ""}>Yes</option>
            <option value="No" ${state.advanced.speakUrdu === "No" ? "selected" : ""}>No</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Child in Labor</label>
          <select id="flt-child-labor" class="form-control-sm">
            <option value="all" ${state.advanced.childLabor === "all" ? "selected" : ""}>All</option>
            <option value="Yes" ${state.advanced.childLabor === "Yes" ? "selected" : ""}>Yes</option>
            <option value="No" ${state.advanced.childLabor === "No" ? "selected" : ""}>No</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">House Ownership</label>
          <select id="flt-house" class="form-control-sm">
            <option value="all" ${state.advanced.house === "all" ? "selected" : ""}>All</option>
            <option value="Owned" ${state.advanced.house === "Owned" ? "selected" : ""}>Owned</option>
            <option value="Rented" ${state.advanced.house === "Rented" ? "selected" : ""}>Rented</option>
          </select>
        </div>
        
      </div>
      
      <!-- Filter Chips Bar -->
      <div id="students-chips-bar" class="filter-chips-bar" style="display: none;"></div>
      
      <div class="table-responsive">
        <table class="table-custom" id="students-table">
          <thead>
            <tr>
              ${getHeaderHTML("students", "studentId", "Student ID")}
              ${getHeaderHTML("students", "name", "Name")}
              ${getHeaderHTML("students", "schoolName", "School")}
              ${getHeaderHTML("students", "class", "Class")}
              ${getHeaderHTML("students", "teacherName", "Teacher")}
              ${getHeaderHTML("students", "gender", "Gender")}
              ${getHeaderHTML("students", "disability", "Disability")}
              ${getHeaderHTML("students", "guardianContact", "Guardian Contact")}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="students-table-body">
            <!-- Dynamic students content -->
          </tbody>
        </table>
      </div>
      <div id="students-pagination" class="table-pagination"></div>
    </div>
  `;
}

function exportFilteredStudents(format) {
  const filteredList = getFilteredStudentsList();
  if (filteredList.length === 0) {
    alert("No student records found matching the current filters to export.");
    return;
  }
  
  const headers = ["Student ID", "Name", "School Name", "Class", "Teacher Name", "Gender", "Age", "Disability Status", "Specify Disability", "Guardian Contact", "Date of Admission", "Pass-out Date", "Result", "Citizenship", "Residency Status", "Mother Tongue", "Orphan", "Refugee"];
  
  if (format === "csv") {
    let csvContent = "\uFEFF"; // UTF-8 BOM for proper Excel encoding
    csvContent += headers.map(h => '"' + h.replace(/"/g, '""') + '"').join(",") + "\r\n";
    
    filteredList.forEach(item => {
      const row = [
        item.studentId || "",
        item.name || "",
        item.schoolName || "",
        item.class || "",
        item.teacherName || "",
        item.gender || "",
        item.age || "",
        item.disability || "No",
        item.specify || "",
        item.guardianContact || "",
        item.dateOfAdmission || "",
        item.passOutDate || "",
        item.result || "",
        item.citizenship || "",
        item.residencyStatus || "",
        item.motherTongue || "",
        item.orphan || "No",
        item.refugee || "No"
      ];
      csvContent += row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",") + "\r\n";
    });
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "students_export_" + Date.now() + ".csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else if (format === "xls") {
    // Generate clean HTML Table for Excel opening
    let htmlText = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:x='urn:schemas-microsoft-com:office:excel' xmlns='http://www.w3.org/TR/REC-html40'>";
    htmlText += "<head><meta charset='UTF-8'><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Filtered Students</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head>";
    htmlText += "<body><table border='1px'><tr style='background-color: #f1f5f9; font-weight: bold;'>";
    
    headers.forEach(h => {
      htmlText += "<th>" + h + "</th>";
    });
    htmlText += "</tr>";
    
    filteredList.forEach(item => {
      htmlText += "<tr>";
      htmlText += "<td>" + (item.studentId || "") + "</td>";
      htmlText += "<td>" + (item.name || "") + "</td>";
      htmlText += "<td>" + (item.schoolName || "") + "</td>";
      htmlText += "<td>" + (item.class || "") + "</td>";
      htmlText += "<td>" + (item.teacherName || "") + "</td>";
      htmlText += "<td>" + (item.gender || "") + "</td>";
      htmlText += "<td>" + (item.age || "") + "</td>";
      htmlText += "<td>" + (item.disability || "No") + "</td>";
      htmlText += "<td>" + (item.specify || "") + "</td>";
      htmlText += "<td>" + (item.guardianContact || "") + "</td>";
      htmlText += "<td>" + (item.dateOfAdmission || "") + "</td>";
      htmlText += "<td>" + (item.passOutDate || "") + "</td>";
      htmlText += "<td>" + (item.result || "") + "</td>";
      htmlText += "<td>" + (item.citizenship || "") + "</td>";
      htmlText += "<td>" + (item.residencyStatus || "") + "</td>";
      htmlText += "<td>" + (item.motherTongue || "") + "</td>";
      htmlText += "<td>" + (item.orphan || "No") + "</td>";
      htmlText += "<td>" + (item.refugee || "No") + "</td>";
      htmlText += "</tr>";
    });
    
    htmlText += "</table></body></html>";
    
    const blob = new Blob([htmlText], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "students_export_" + Date.now() + ".xls");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

function renderStudentsTable() {
  const body = document.getElementById("students-table-body");
  const pagination = document.getElementById("students-pagination");
  if (!body || !pagination) return;
  
  // Save scroll positions
  const tableContainer = body.closest(".table-responsive");
  const tableScrollTop = tableContainer ? tableContainer.scrollTop : 0;
  const tableScrollLeft = tableContainer ? tableContainer.scrollLeft : 0;
  const pageScrollTop = window.scrollY || document.documentElement.scrollTop;
  
  const state = tableStates.students;
  const filteredStudents = getFilteredStudentsList();
  
  // To get the total list count before filters are applied, but after teacher isolation
  let rawStudents = window.db.getStudents();
  const teachers = window.db.getTeachers();
  const schools = window.db.getSchools();
  
  if (currentUser.role === "Teacher") {
    const activeTeacher = teachers.find(t => t.teacherId === currentUser.teacherId);
    if (activeTeacher) {
      const school = schools.find(s => s.schoolCode === activeTeacher.schoolId);
      if (school) {
        rawStudents = rawStudents.filter(s => s.schoolName === school.name);
      } else {
        rawStudents = [];
      }
    } else {
      rawStudents = [];
    }
  }
  const totalBeforeFilters = rawStudents.length;
  
  const { pageData, startIndex, endIndex, total, totalPages } = getPageData(filteredStudents, state);
  
  // Render Summary Text
  const summaryEl = document.getElementById("students-filter-summary");
  if (summaryEl) {
    summaryEl.textContent = "Showing " + total + " of " + totalBeforeFilters + " students";
  }
  
  // Render Chips
  const chipsBar = document.getElementById("students-chips-bar");
  if (chipsBar && currentUser.role === "Admin") {
    let chipsHTML = "";
    
    const filterLabels = {
      school: "School",
      teacherId: "Teacher",
      grade: "Grade",
      gender: "Gender",
      disability: "Disability",
      result: "Result",
      enrollmentStatus: "Enrollment",
      admissionYear: "Adm. Year",
      graduationYear: "Grad. Year",
      ageRange: "Age",
      orphan: "Orphan",
      refugee: "Refugee",
      citizenship: "Citizenship",
      residency: "Residency",
      motherTongue: "Tongue",
      speakUrdu: "Urdu",
      childLabor: "Labor",
      house: "House"
    };
    
    let activeChips = [];
    
    Object.keys(state.advanced).forEach(k => {
      const val = state.advanced[k];
      if (val !== "all") {
        let displayVal = val;
        if (k === "teacherId") {
          const teacher = teachers.find(t => t.teacherId === val);
          if (teacher) displayVal = teacher.name;
        } else if (k === "disability") {
          displayVal = val === "yes" ? "Has Disability" : "No Disability";
        } else if (k === "childLabor") {
          displayVal = val === "yes" ? "Yes" : "No";
        }
        
        activeChips.push(`
          <div class="filter-chip">
            <span>${filterLabels[k] || k}: ${displayVal}</span>
            <button type="button" class="filter-chip-remove" onclick="removeStudentFilter('${k}')">&times;</button>
          </div>
        `);
      }
    });
    
    if (activeChips.length > 0) {
      chipsHTML = `
        <div class="filter-chip-list">
          ${activeChips.join("")}
          <button type="button" class="btn btn-secondary btn-sm" onclick="clearAllStudentFilters()" style="padding: 0.2rem 0.65rem; font-size: 0.8rem; border-radius: 20px; font-weight: 500; height: 26px; display: inline-flex; align-items: center;">Clear Filters</button>
        </div>
      `;
      chipsBar.style.display = "flex";
    } else {
      chipsBar.style.display = "none";
      chipsBar.innerHTML = "";
    }
    
    if (chipsHTML) {
      chipsBar.innerHTML = chipsHTML;
    }
  }
  
  let html = "";
  pageData.forEach(student => {
    let actionButtons = "";
    if (currentUser.role === "Admin") {
      actionButtons = `
        <button class="btn-icon" onclick="viewStudentDetails('${student.studentId}')" title="View details"><i data-lucide="eye"></i></button>
        <button class="btn-icon" onclick="editStudentDetails('${student.studentId}')" title="Edit record"><i data-lucide="edit"></i></button>
        <button class="btn-icon btn-icon-danger" onclick="deleteStudentConfirm('${student.studentId}')" title="Delete record"><i data-lucide="trash-2"></i></button>
      `;
    } else {
      actionButtons = `
        <button class="btn-icon" onclick="viewStudentDetails('${student.studentId}')" title="View details"><i data-lucide="eye"></i></button>
        <button class="btn-icon" onclick="editStudentDetails('${student.studentId}')" title="Edit record"><i data-lucide="edit"></i></button>
      `;
    }
    
    html += `
      <tr>
        <td><strong>${student.studentId}</strong></td>
        <td>${student.name}</td>
        <td>${student.schoolName}</td>
        <td>${student.class}</td>
        <td>${student.teacherName}</td>
        <td>${student.gender}</td>
        <td>${student.disability === "Yes" ? `<span class="badge badge-warning">${student.specify}</span>` : `<span class="badge badge-success">No</span>`}</td>
        <td>${student.guardianContact}</td>
        <td>
          <div class="table-actions">
            ${actionButtons}
          </div>
        </td>
      </tr>
    `;
  });
  
  if (total === 0) {
    html = `<tr><td colspan="9" style="text-align: center; padding: 2rem;">No students found matching your criteria.</td></tr>`;
  }
  body.innerHTML = html;
  
  pagination.innerHTML = renderPaginationHTML("students", startIndex, endIndex, total, totalPages, state);
  
  // Restore scroll positions
  if (tableContainer) {
    tableContainer.scrollTop = tableScrollTop;
    tableContainer.scrollLeft = tableScrollLeft;
  }
  window.scrollTo(0, pageScrollTop);
  
  // Bind pagination clicks
  const prevBtn = document.getElementById("students-prev-btn");
  const nextBtn = document.getElementById("students-next-btn");
  if (prevBtn) prevBtn.addEventListener("click", () => { state.page--; renderStudentsTable(); if (window.lucide) window.lucide.createIcons(); });
  if (nextBtn) nextBtn.addEventListener("click", () => { state.page++; renderStudentsTable(); if (window.lucide) window.lucide.createIcons(); });
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
  initFloatingScrollbars();
}

function bindStudentsPageEvents() {
  const searchInput = document.getElementById("students-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      tableStates.students.search = e.target.value;
      tableStates.students.page = 1;
      renderStudentsTable();
    });
  }
  
  const toggleBtn = document.getElementById("btn-toggle-filters");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const state = tableStates.students;
      state.showFiltersPanel = !state.showFiltersPanel;
      
      const panel = document.getElementById("students-filters-panel");
      if (panel) {
        panel.style.display = state.showFiltersPanel ? "grid" : "none";
      }
      
      toggleBtn.classList.toggle("active", state.showFiltersPanel);
      
      const activeFiltersCount = Object.keys(state.advanced).filter(k => state.advanced[k] !== "all").length;
      toggleBtn.innerHTML = '<i data-lucide="sliders"></i> ' + (activeFiltersCount > 0 ? 'Filters (' + activeFiltersCount + ')' : 'Advanced Filters');
      if (window.lucide) window.lucide.createIcons();
      
      setTimeout(initFloatingScrollbars, 20);
    });
  }
  
  // Bind export dropdown actions
  const exportBtn = document.getElementById("btn-export-students");
  const exportMenu = document.getElementById("export-dropdown-menu");
  if (exportBtn && exportMenu) {
    exportBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isHidden = exportMenu.style.display === "none" || !exportMenu.style.display;
      exportMenu.style.display = isHidden ? "block" : "none";
    });
    
    document.addEventListener("click", () => {
      exportMenu.style.display = "none";
    });
  }
  
  // Bind change events to all 18 selects (if elements exist in DOM)
  const filterSelectIds = [
    { id: "flt-school", key: "school" },
    { id: "flt-teacher", key: "teacherId" },
    { id: "flt-grade", key: "grade" },
    { id: "flt-gender", key: "gender" },
    { id: "flt-disability", key: "disability" },
    { id: "flt-result", key: "result" },
    { id: "flt-enroll-status", key: "enrollmentStatus" },
    { id: "flt-admission-year", key: "admissionYear" },
    { id: "flt-graduation-year", key: "graduationYear" },
    { id: "flt-age-range", key: "ageRange" },
    { id: "flt-orphan", key: "orphan" },
    { id: "flt-refugee", key: "refugee" },
    { id: "flt-citizenship", key: "citizenship" },
    { id: "flt-residency", key: "residency" },
    { id: "flt-tongue", key: "motherTongue" },
    { id: "flt-speak-urdu", key: "speakUrdu" },
    { id: "flt-child-labor", key: "childLabor" },
    { id: "flt-house", key: "house" }
  ];
  
  filterSelectIds.forEach(item => {
    const el = document.getElementById(item.id);
    if (el) {
      el.addEventListener("change", (e) => {
        tableStates.students.advanced[item.key] = e.target.value;
        tableStates.students.page = 1;
        updateFiltersBadge();
        renderStudentsTable();
      });
    }
  });
  
  // Register global helper actions
  window.removeStudentFilter = function(key) {
    tableStates.students.advanced[key] = "all";
    tableStates.students.page = 1;
    const idMap = {
      school: "flt-school",
      teacherId: "flt-teacher",
      grade: "flt-grade",
      gender: "flt-gender",
      disability: "flt-disability",
      result: "flt-result",
      enrollmentStatus: "flt-enroll-status",
      admissionYear: "flt-admission-year",
      graduationYear: "flt-graduation-year",
      ageRange: "flt-age-range",
      orphan: "flt-orphan",
      refugee: "flt-refugee",
      citizenship: "flt-citizenship",
      residency: "flt-residency",
      motherTongue: "flt-tongue",
      speakUrdu: "flt-speak-urdu",
      childLabor: "flt-child-labor",
      house: "flt-house"
    };
    const el = document.getElementById(idMap[key]);
    if (el) el.value = "all";
    updateFiltersBadge();
    renderStudentsTable();
  };
  
  window.clearAllStudentFilters = function() {
    const state = tableStates.students;
    Object.keys(state.advanced).forEach(k => {
      state.advanced[k] = "all";
    });
    state.search = "";
    state.page = 1;
    
    const selects = document.querySelectorAll(".advanced-filters-panel select");
    selects.forEach(sel => sel.value = "all");
    
    const searchInput = document.getElementById("students-search");
    if (searchInput) searchInput.value = "";
    
    updateFiltersBadge();
    renderStudentsTable();
  };
  
  window.updateFiltersBadge = function() {
    const state = tableStates.students;
    let activeFiltersCount = 0;
    Object.keys(state.advanced).forEach(k => {
      if (state.advanced[k] !== "all") activeFiltersCount++;
    });
    
    const toggleBtn = document.getElementById("btn-toggle-filters");
    if (toggleBtn) {
      toggleBtn.innerHTML = '<i data-lucide="sliders"></i> ' + (activeFiltersCount > 0 ? 'Filters (' + activeFiltersCount + ')' : 'Advanced Filters');
      if (window.lucide) window.lucide.createIcons();
    }
  };
  
  window.exportFilteredStudents = exportFilteredStudents;
  
  renderStudentsTable();
}

// 6. VIEW STUDENT DETAILS MODAL/DRAWER
function viewStudentDetails(studentId) {
  const student = window.db.getStudents().find(s => s.studentId === studentId);
  if (!student) return;
  const guardian = window.db.getGuardians().find(g => g.guardianId === student.guardianId) || {};
  const teacher = window.db.getTeachers().find(t => t.teacherId === student.teacherId) || {};
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay" id="details-modal-overlay">
      <div class="modal-drawer">
        <div class="modal-header">
          <div class="modal-title-wrapper">
            <i data-lucide="user"></i>
            <span class="modal-title">Student Profile Detail</span>
          </div>
          <button class="modal-close" onclick="closeDetailsModal()">&times;</button>
        </div>
        <div class="modal-body">
          <!-- General Info Section -->
          <div class="detail-section">
            <h4 class="detail-section-title">General Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Student ID</span><span class="detail-value">${student.studentId}</span></div>
              <div class="detail-item"><span class="detail-label">Name</span><span class="detail-value">${student.name}</span></div>
              <div class="detail-item"><span class="detail-label">B-Form Number</span><span class="detail-value">${student.bFormNumber}</span></div>
              <div class="detail-item"><span class="detail-label">Date of Birth</span><span class="detail-value">${student.dateOfBirth}</span></div>
              <div class="detail-item"><span class="detail-label">Age</span><span class="detail-value">${student.age} years</span></div>
              <div class="detail-item"><span class="detail-label">Gender</span><span class="detail-value">${student.gender}</span></div>
            </div>
          </div>
          
          <!-- Academic Info Section -->
          <div class="detail-section">
            <h4 class="detail-section-title">Academic Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">School</span><span class="detail-value">${student.schoolName}</span></div>
              <div class="detail-item"><span class="detail-label">Class</span><span class="detail-value">${student.class}</span></div>
              <div class="detail-item"><span class="detail-label">Assigned Teacher</span><span class="detail-value">${teacher.name || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Admission Date</span><span class="detail-value">${student.dateOfAdmission}</span></div>
              <div class="detail-item"><span class="detail-label">Pass-out Date</span><span class="detail-value">${student.passOutDate || "Currently Enrolled"}</span></div>
              <div class="detail-item"><span class="detail-label">Result</span><span class="detail-value"><span class="badge ${student.result.toLowerCase() === 'pass' ? 'badge-success' : (student.result.toLowerCase() === 'fail' ? 'badge-danger' : 'badge-warning')}">${student.result}</span></span></div>
            </div>
          </div>
          
          <!-- Personal Info Section -->
          <div class="detail-section">
            <h4 class="detail-section-title">Personal Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Orphan</span><span class="detail-value">${student.orphan}</span></div>
              <div class="detail-item"><span class="detail-label">Disability</span><span class="detail-value">${student.disability}</span></div>
              <div class="detail-item"><span class="detail-label">Disability Type</span><span class="detail-value">${student.specify || "None"}</span></div>
              <div class="detail-item"><span class="detail-label">Refugee</span><span class="detail-value">${student.refugee}</span></div>
              <div class="detail-item"><span class="detail-label">Child In Labor</span><span class="detail-value">${student.childInLabor || "None"}</span></div>
              <div class="detail-item"><span class="detail-label">Mother Tongue</span><span class="detail-value">${student.motherTongue}</span></div>
              <div class="detail-item"><span class="detail-label">Can Speak Urdu</span><span class="detail-value">${student.canUnderstandUrdu}</span></div>
              <div class="detail-item"><span class="detail-label">Citizenship</span><span class="detail-value">${student.citizenship}</span></div>
              <div class="detail-item"><span class="detail-label">Residency Status</span><span class="detail-value">${student.residencyStatus}</span></div>
              <div class="detail-item"><span class="detail-label">House Ownership</span><span class="detail-value">${student.house}</span></div>
            </div>
          </div>
          
          <!-- Guardian Info Section -->
          <div class="detail-section">
            <h4 class="detail-section-title">Guardian Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Guardian Name</span><span class="detail-value">${guardian.name || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Guardian CNIC</span><span class="detail-value">${guardian.cnic || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Guardian Contact</span><span class="detail-value">${guardian.contactNo || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Guardian Occupation</span><span class="detail-value">${guardian.occupation || "N/A"}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("details-modal-overlay");
  setTimeout(() => {
    overlay.classList.add("active");
  }, 10);
  
  if (window.lucide) window.lucide.createIcons();
}

function closeDetailsModal() {
  const overlay = document.getElementById("details-modal-overlay");
  if (overlay) {
    overlay.classList.remove("active");
    setTimeout(() => {
      overlay.remove();
    }, 250);
  }
}

// EDIT STUDENT DETAILS MODAL/DRAWER (Admin and Teacher)
function editStudentDetails(studentId) {
  const student = window.db.getStudents().find(s => s.studentId === studentId);
  if (!student) return;
  
  // Security guard for teacher role
  if (currentUser.role === "Teacher") {
    const activeTeacher = window.db.getTeachers().find(t => t.teacherId === currentUser.teacherId);
    const teacherSchool = window.db.getSchools().find(s => s.schoolCode === activeTeacher?.schoolId);
    if (!teacherSchool || student.schoolName !== teacherSchool.name) {
      alert("Access Denied: You can only edit students belonging to your own school.");
      return;
    }
  }

  const guardian = window.db.getGuardians().find(g => g.guardianId === student.guardianId) || {};
  const teachers = window.db.getTeachers();
  const schools = window.db.getSchools();
  const isAdmin = currentUser.role === "Admin";
  
  let schoolFieldHTML = "";
  let teacherFieldHTML = "";
  
  if (isAdmin) {
    schoolFieldHTML = `
      <div class="form-group">
        <label class="form-label">School Name</label>
        <select id="edit-std-school" class="form-control" required>
          ${schools.map(s => `<option value="${s.name}" ${student.schoolName === s.name ? "selected" : ""}>${s.name}</option>`).join("")}
        </select>
      </div>
    `;
    teacherFieldHTML = `
      <div class="form-group">
        <label class="form-label">Teacher</label>
        <select id="edit-std-teacher" class="form-control" required>
          ${teachers.map(t => `<option value="${t.teacherId}" ${student.teacherId === t.teacherId ? "selected" : ""}>${t.name}</option>`).join("")}
        </select>
      </div>
    `;
  } else {
    schoolFieldHTML = `
      <div class="form-group">
        <label class="form-label">School Name</label>
        <input type="text" class="form-control" value="${student.schoolName}" readonly>
        <select id="edit-std-school" class="form-control" style="display:none;" required>
          <option value="${student.schoolName}" selected>${student.schoolName}</option>
        </select>
      </div>
    `;
    teacherFieldHTML = `
      <input type="hidden" id="edit-std-teacher" value="${student.teacherId}">
    `;
  }
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay" id="edit-modal-overlay">
      <div class="modal-drawer" style="max-width: 650px;">
        <div class="modal-header">
          <div class="modal-title-wrapper">
            <i data-lucide="edit"></i>
            <span class="modal-title">Edit Student Details</span>
          </div>
          <button class="modal-close" onclick="closeEditModal()">&times;</button>
        </div>
        <form id="edit-student-form" style="display: flex; flex-direction: column; height: calc(100% - 70px);">
          <div class="modal-body" style="flex: 1; padding: 1.5rem; overflow-y: auto;">
            
            <div class="detail-section">
              <h4 class="detail-section-title">Student Information</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Full Name</label>
                  <input type="text" id="edit-std-name" class="form-control" value="${student.name}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">B-Form Number</label>
                  <input type="text" id="edit-std-bform" class="form-control" value="${student.bFormNumber}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Date of Birth</label>
                  <input type="date" id="edit-std-dob" class="form-control" value="${student.dateOfBirth}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Gender</label>
                  <select id="edit-std-gender" class="form-control" required>
                    <option value="Male" ${student.gender === "Male" ? "selected" : ""}>Male</option>
                    <option value="Female" ${student.gender === "Female" ? "selected" : ""}>Female</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">School Placement</h4>
              <div class="form-grid">
                ${schoolFieldHTML}
                <div class="form-group">
                  <label class="form-label">Class</label>
                  <select id="edit-std-class" class="form-control" required>
                    <option value="Prep" ${student.class === "Prep" ? "selected" : ""}>Prep</option>
                    <option value="Grade 1" ${student.class === "Grade 1" ? "selected" : ""}>Grade 1</option>
                    <option value="Grade 2" ${student.class === "Grade 2" ? "selected" : ""}>Grade 2</option>
                    <option value="Grade 3" ${student.class === "Grade 3" ? "selected" : ""}>Grade 3</option>
                    <option value="Grade 4" ${student.class === "Grade 4" ? "selected" : ""}>Grade 4</option>
                    <option value="Grade 5" ${student.class === "Grade 5" ? "selected" : ""}>Grade 5</option>
                    <option value="Graduated" ${student.class === "Graduated" ? "selected" : ""}>Graduated</option>
                  </select>
                </div>
                ${teacherFieldHTML}
                <div class="form-group">
                  <label class="form-label">Admission Date</label>
                  <input type="date" id="edit-std-admdate" class="form-control" value="${student.dateOfAdmission}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Pass-out Date</label>
                  <input type="date" id="edit-std-passdate" class="form-control" value="${student.passOutDate || ""}">
                </div>
                <div class="form-group">
                  <label class="form-label">Academic Result</label>
                  <select id="edit-std-result" class="form-control" required>
                    <option value="Pass" ${student.result === "Pass" ? "selected" : ""}>Pass</option>
                    <option value="Fail" ${student.result === "Fail" ? "selected" : ""}>Fail</option>
                    <option value="Dropout" ${student.result === "Dropout" ? "selected" : ""}>Dropout</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Personal Characteristics</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Orphan</label>
                  <select id="edit-std-orphan" class="form-control">
                    <option value="Yes" ${student.orphan === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${student.orphan === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Disability</label>
                  <select id="edit-std-disability" class="form-control">
                    <option value="Yes" ${student.disability === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${student.disability === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Disability Specify</label>
                  <select id="edit-std-specify" class="form-control">
                    <option value="None" ${student.specify === "None" ? "selected" : ""}>None</option>
                    <option value="Physical" ${student.specify === "Physical" ? "selected" : ""}>Physical</option>
                    <option value="Mental" ${student.specify === "Mental" ? "selected" : ""}>Mental</option>
                    <option value="Hearing" ${student.specify === "Hearing" ? "selected" : ""}>Hearing</option>
                    <option value="Visual" ${student.specify === "Visual" ? "selected" : ""}>Visual</option>
                    <option value="Speech" ${student.specify === "Speech" ? "selected" : ""}>Speech</option>
                    <option value="Intellectual" ${student.specify === "Intellectual" ? "selected" : ""}>Intellectual</option>
                    <option value="Multiple" ${student.specify === "Multiple" ? "selected" : ""}>Multiple</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Refugee</label>
                  <select id="edit-std-refugee" class="form-control">
                    <option value="Yes" ${student.refugee === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${student.refugee === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Child In Labor</label>
                  <input type="text" id="edit-std-labor" class="form-control" value="${student.childInLabor || "None"}">
                </div>
                <div class="form-group">
                  <label class="form-label">Mother Tongue</label>
                  <select id="edit-std-tongue" class="form-control">
                    <option value="Urdu" ${student.motherTongue === "Urdu" ? "selected" : ""}>Urdu</option>
                    <option value="Pashto" ${student.motherTongue === "Pashto" ? "selected" : ""}>Pashto</option>
                    <option value="Punjabi" ${student.motherTongue === "Punjabi" ? "selected" : ""}>Punjabi</option>
                    <option value="Sindhi" ${student.motherTongue === "Sindhi" ? "selected" : ""}>Sindhi</option>
                    <option value="Balochi" ${student.motherTongue === "Balochi" ? "selected" : ""}>Balochi</option>
                    <option value="Saraiki" ${student.motherTongue === "Saraiki" ? "selected" : ""}>Saraiki</option>
                    <option value="Hindko" ${student.motherTongue === "Hindko" ? "selected" : ""}>Hindko</option>
                    <option value="Brahui" ${student.motherTongue === "Brahui" ? "selected" : ""}>Brahui</option>
                    <option value="Shina" ${student.motherTongue === "Shina" ? "selected" : ""}>Shina</option>
                    <option value="Kashmiri" ${student.motherTongue === "Kashmiri" ? "selected" : ""}>Kashmiri</option>
                    <option value="English" ${student.motherTongue === "English" ? "selected" : ""}>English</option>
                    <option value="Other" ${student.motherTongue === "Other" ? "selected" : ""}>Other</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Can understand Urdu</label>
                  <select id="edit-std-urdu" class="form-control">
                    <option value="Yes" ${student.canUnderstandUrdu === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${student.canUnderstandUrdu === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Citizenship</label>
                  <select id="edit-std-citizenship" class="form-control">
                    <option value="Pakistani" ${student.citizenship === "Pakistani" ? "selected" : ""}>Pakistani</option>
                    <option value="Refugee" ${student.citizenship === "Refugee" ? "selected" : ""}>Refugee</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Residency Status</label>
                  <select id="edit-std-residency" class="form-control">
                    <option value="Permanent" ${student.residencyStatus === "Permanent" ? "selected" : ""}>Permanent</option>
                    <option value="Temporary" ${student.residencyStatus === "Temporary" ? "selected" : ""}>Temporary</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">House Ownership</label>
                  <select id="edit-std-house" class="form-control">
                    <option value="Owned" ${student.house === "Owned" ? "selected" : ""}>Owned</option>
                    <option value="Rented" ${student.house === "Rented" ? "selected" : ""}>Rented</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Guardian Information</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Guardian Name</label>
                  <input type="text" id="edit-grd-name" class="form-control" value="${guardian.name || ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Guardian CNIC</label>
                  <input type="text" id="edit-grd-cnic" class="form-control" value="${guardian.cnic || ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Guardian Contact</label>
                  <input type="text" id="edit-grd-contact" class="form-control" value="${guardian.contactNo || ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Guardian Occupation</label>
                  <input type="text" id="edit-grd-occ" class="form-control" value="${guardian.occupation || ""}" required>
                </div>
              </div>
            </div>
            
          </div>
          <div class="form-actions-footer" style="padding: 1rem 1.5rem; background-color: var(--bg-app); border-top: 1px solid var(--border);">
            <button type="button" class="btn btn-secondary" onclick="closeEditModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("edit-modal-overlay");
  setTimeout(() => {
    overlay.classList.add("active");
  }, 10);
  
  if (window.lucide) window.lucide.createIcons();
  
  // Submit action
  const form = document.getElementById("edit-student-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const students = window.db.getStudents();
    const guardians = window.db.getGuardians();
    
    const stdIdx = students.findIndex(s => s.studentId === studentId);
    if (stdIdx === -1) return;
    
    // Update student fields
    const updatedStudent = {
      ...students[stdIdx],
      name: document.getElementById("edit-std-name").value.trim(),
      bFormNumber: document.getElementById("edit-std-bform").value.trim(),
      dateOfBirth: document.getElementById("edit-std-dob").value,
      age: calculateAge(document.getElementById("edit-std-dob").value),
      gender: document.getElementById("edit-std-gender").value,
      schoolName: document.getElementById("edit-std-school").value,
      class: document.getElementById("edit-std-class").value,
      teacherId: document.getElementById("edit-std-teacher").value,
      dateOfAdmission: document.getElementById("edit-std-admdate").value,
      passOutDate: document.getElementById("edit-std-passdate").value,
      result: document.getElementById("edit-std-result").value,
      orphan: document.getElementById("edit-std-orphan").value,
      disability: document.getElementById("edit-std-disability").value,
      specify: document.getElementById("edit-std-specify").value,
      refugee: document.getElementById("edit-std-refugee").value,
      childInLabor: document.getElementById("edit-std-labor").value.trim(),
      motherTongue: document.getElementById("edit-std-tongue").value,
      canUnderstandUrdu: document.getElementById("edit-std-urdu").value,
      citizenship: document.getElementById("edit-std-citizenship").value,
      residencyStatus: document.getElementById("edit-std-residency").value,
      house: document.getElementById("edit-std-house").value
    };
    
    students[stdIdx] = updatedStudent;
    window.db.saveStudents(students);
    
    // Update Guardian fields
    const grdIdx = guardians.findIndex(g => g.guardianId === student.guardianId);
    if (grdIdx !== -1) {
      guardians[grdIdx] = {
        ...guardians[grdIdx],
        name: document.getElementById("edit-grd-name").value.trim(),
        cnic: document.getElementById("edit-grd-cnic").value.trim(),
        contactNo: document.getElementById("edit-grd-contact").value.trim(),
        occupation: document.getElementById("edit-grd-occ").value.trim()
      };
      window.db.saveGuardians(guardians);
    }
    
    closeEditModal();
    renderStudentsTable();
    showAlert("Student record updated successfully!");
  });
}

function closeEditModal() {
  const overlay = document.getElementById("edit-modal-overlay");
  if (overlay) {
    overlay.classList.remove("active");
    setTimeout(() => {
      overlay.remove();
    }, 250);
  }
}

function calculateAge(dobString) {
  if (!dobString) return 0;
  const birth = new Date(dobString);
  const diff = Date.now() - birth.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}

// DELETE STUDENT RECORD CONFIRMATION (Admin Only)
function deleteStudentConfirm(studentId) {
  const student = window.db.getStudents().find(s => s.studentId === studentId);
  if (!student) return;
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay-center" id="delete-modal-overlay">
      <div class="modal-center">
        <div class="modal-header" style="background-color: var(--danger-light); color: var(--danger);">
          <div class="modal-title-wrapper">
            <i data-lucide="alert-triangle"></i>
            <span class="modal-title">Delete Student Record</span>
          </div>
          <button class="modal-close" onclick="closeDeleteModal()" style="color: var(--danger);">&times;</button>
        </div>
        <div style="padding: 1.5rem;">
          <p style="margin-bottom: 1.5rem; font-size: 0.95rem;">
            Are you sure you want to delete the record for <strong>${student.name}</strong> (${student.studentId})? 
            This action cannot be undone and will also delete their attendance and guardian records.
          </p>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
            <button class="btn btn-secondary" onclick="closeDeleteModal()">Cancel</button>
            <button class="btn btn-danger" onclick="executeDeleteStudent('${student.studentId}')">Delete Permanently</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("delete-modal-overlay");
  setTimeout(() => {
    overlay.classList.add("active");
  }, 10);
  
  if (window.lucide) window.lucide.createIcons();
}

function executeDeleteStudent(studentId) {
  window.db.deleteStudent(studentId);
  closeDeleteModal();
  renderStudentsTable();
  showAlert("Student record deleted.", "danger");
}

function closeDeleteModal() {
  const overlay = document.getElementById("delete-modal-overlay");
  if (overlay) {
    overlay.classList.remove("active");
    setTimeout(() => {
      overlay.remove();
    }, 200);
  }
}

// 7. TEACHERS PAGE LISTING, VIEW, EDIT & DELETE (Admin Only)
function getTeachersPageTemplate() {
  const state = tableStates.teachers;
  const schools = window.db.getSchools();
  
  return `
    <div class="section-card">
      <div class="section-header">
        <h3 class="section-title">Teachers Registry</h3>
        <button class="btn btn-primary" onclick="addTeacherDialog()">
          <i data-lucide="plus-circle"></i> Add Teacher Profile
        </button>
      </div>
      
      <div class="actions-bar">
        <div class="search-input-wrapper">
          <i data-lucide="search"></i>
          <input type="text" id="teachers-search" class="search-input" placeholder="Search by Teacher ID, Name, CNIC..." value="${state.search}">
        </div>
        <select id="teachers-filter-school" class="filter-select">
          <option value="all">All Schools</option>
          ${schools.map(s => `<option value="${s.schoolCode}" ${state.filter === s.schoolCode ? "selected" : ""}>${s.name}</option>`).join("")}
        </select>
        ${getLimitSelectorHTML("teachers")}
      </div>
      
      <div class="table-responsive">
        <table class="table-custom">
          <thead>
            <tr>
              ${getHeaderHTML("teachers", "teacherId", "Teacher ID")}
              ${getHeaderHTML("teachers", "name", "Name")}
              ${getHeaderHTML("teachers", "schoolId", "School")}
              ${getHeaderHTML("teachers", "qualification", "Qualification")}
              ${getHeaderHTML("teachers", "employmentStatus", "Employment Status")}
              ${getHeaderHTML("teachers", "contactNo", "Contact Number")}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="teachers-table-body">
            <!-- Dynamic content -->
          </tbody>
        </table>
      </div>
      
      <div class="pagination" id="teachers-pagination"></div>
    </div>
  `;
}

function renderTeachersTable() {
  const body = document.getElementById("teachers-table-body");
  const pagination = document.getElementById("teachers-pagination");
  if (!body || !pagination) return;
  
  // Save scroll positions
  const tableContainer = body.closest(".table-responsive");
  const tableScrollTop = tableContainer ? tableContainer.scrollTop : 0;
  const tableScrollLeft = tableContainer ? tableContainer.scrollLeft : 0;
  const pageScrollTop = window.scrollY || document.documentElement.scrollTop;
  
  const state = tableStates.teachers;
  let teachers = window.db.getTeachers();
  const schools = window.db.getSchools();
  
  // Search
  if (state.search) {
    const q = state.search.toLowerCase();
    teachers = teachers.filter(t => 
      t.teacherId.toLowerCase().includes(q) || 
      t.name.toLowerCase().includes(q) || 
      t.cnic.includes(q)
    );
  }
  
  // Filter by school
  if (state.filter !== "all") {
    teachers = teachers.filter(t => t.schoolId === state.filter);
  }
  
  // Sort
  teachers = sortDataset(teachers, state.sortBy, state.sortOrder);
  
  const { pageData, startIndex, endIndex, total, totalPages } = getPageData(teachers, state);
  
  let html = "";
  pageData.forEach(teacher => {
    const school = schools.find(s => s.schoolCode === teacher.schoolId);
    const statusBadge = teacher.employmentStatus.toLowerCase() === "employed" ? "badge-success" : "badge-danger";
    
    html += `
      <tr>
        <td><strong>${teacher.teacherId}</strong></td>
        <td>${teacher.name}</td>
        <td>${school ? school.name : "Unassigned"}</td>
        <td>${teacher.qualification}</td>
        <td><span class="badge ${statusBadge}">${teacher.employmentStatus}</span></td>
        <td>${teacher.contactNo}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" onclick="viewTeacherDetails('${teacher.teacherId}')" title="View Details"><i data-lucide="eye"></i></button>
            <button class="btn-icon" onclick="editTeacherDetails('${teacher.teacherId}')" title="Edit Teacher"><i data-lucide="edit"></i></button>
            <button class="btn-icon btn-icon-danger" onclick="deleteTeacherConfirm('${teacher.teacherId}')" title="Delete Profile"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      </tr>
    `;
  });
  
  if (total === 0) {
    html = `<tr><td colspan="7" style="text-align: center; padding: 2rem;">No teachers registered.</td></tr>`;
  }
  body.innerHTML = html;
  
  pagination.innerHTML = renderPaginationHTML("teachers", startIndex, endIndex, total, totalPages, state);
  
  // Restore scroll positions
  if (tableContainer) {
    tableContainer.scrollTop = tableScrollTop;
    tableContainer.scrollLeft = tableScrollLeft;
  }
  window.scrollTo(0, pageScrollTop);
  
  const prevBtn = document.getElementById("teachers-prev-btn");
  const nextBtn = document.getElementById("teachers-next-btn");
  if (prevBtn) prevBtn.addEventListener("click", () => { state.page--; renderTeachersTable(); if (window.lucide) window.lucide.createIcons(); });
  if (nextBtn) nextBtn.addEventListener("click", () => { state.page++; renderTeachersTable(); if (window.lucide) window.lucide.createIcons(); });
  
  if (window.lucide) window.lucide.createIcons();
  initFloatingScrollbars();
}

function bindTeachersPageEvents() {
  const searchInput = document.getElementById("teachers-search");
  const schoolFilter = document.getElementById("teachers-filter-school");
  
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      tableStates.teachers.search = e.target.value;
      tableStates.teachers.page = 1;
      renderTeachersTable();
    });
  }
  
  if (schoolFilter) {
    schoolFilter.addEventListener("change", (e) => {
      tableStates.teachers.filter = e.target.value;
      tableStates.teachers.page = 1;
      renderTeachersTable();
    });
  }
  
  renderTeachersTable();
}

// VIEW TEACHER DETAILS MODAL/DRAWER
function viewTeacherDetails(teacherId) {
  const teacher = window.db.getTeachers().find(t => t.teacherId === teacherId);
  if (!teacher) return;
  const school = window.db.getSchools().find(s => s.schoolCode === teacher.schoolId) || {};
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay" id="details-modal-overlay">
      <div class="modal-drawer">
        <div class="modal-header">
          <div class="modal-title-wrapper">
            <i data-lucide="graduation-cap"></i>
            <span class="modal-title">Teacher Profile Detail</span>
          </div>
          <button class="modal-close" onclick="closeDetailsModal()">&times;</button>
        </div>
        <div class="modal-body">
          <div class="detail-section">
            <h4 class="detail-section-title">General</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Teacher ID</span><span class="detail-value">${teacher.teacherId}</span></div>
              <div class="detail-item"><span class="detail-label">Name</span><span class="detail-value">${teacher.name}</span></div>
              <div class="detail-item"><span class="detail-label">CNIC</span><span class="detail-value">${teacher.cnic}</span></div>
              <div class="detail-item"><span class="detail-label">Contact Number</span><span class="detail-value">${teacher.contactNo}</span></div>
              <div class="detail-item"><span class="detail-label">School ID</span><span class="detail-value">${teacher.schoolId}</span></div>
              <div class="detail-item"><span class="detail-label">School Name</span><span class="detail-value">${school.name || "N/A"}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">Qualifications</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Qualification</span><span class="detail-value">${teacher.qualification}</span></div>
              <div class="detail-item"><span class="detail-label">Professional Qualification</span><span class="detail-value">${teacher.professionalQualification || "None"}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">Employment</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Date Joined</span><span class="detail-value">${teacher.dateOfJoining}</span></div>
              <div class="detail-item"><span class="detail-label">Employment Status</span><span class="detail-value">${teacher.employmentStatus}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">Training</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Last Training Taken</span><span class="detail-value">${teacher.lastTrainingTaken || "No trainings taken"}</span></div>
              <div class="detail-item"><span class="detail-label">Number of Trainings</span><span class="detail-value">${teacher.noOfTrainingsAttended}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">Technology</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Android Phone</span><span class="detail-value">${teacher.androidPhone}</span></div>
              <div class="detail-item"><span class="detail-label">Internet Access</span><span class="detail-value">${teacher.internetAccess}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">Bank Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Bank Name</span><span class="detail-value">${teacher.bankName}</span></div>
              <div class="detail-item"><span class="detail-label">Bank Account Number</span><span class="detail-value">${teacher.bankAccountNo}</span></div>
              <div class="detail-item"><span class="detail-label">IBAN</span><span class="detail-value">${teacher.iban}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("details-modal-overlay");
  setTimeout(() => overlay.classList.add("active"), 10);
  if (window.lucide) window.lucide.createIcons();
}

// ADD/EDIT TEACHER DIALOG
function addTeacherDialog() {
  renderTeacherFormModal(null);
}

function editTeacherDetails(teacherId) {
  const teacher = window.db.getTeachers().find(t => t.teacherId === teacherId);
  renderTeacherFormModal(teacher);
}

function renderTeacherFormModal(teacher = null) {
  const isEdit = !!teacher;
  const schools = window.db.getSchools();
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay" id="edit-modal-overlay">
      <div class="modal-drawer" style="max-width: 650px;">
        <div class="modal-header">
          <div class="modal-title-wrapper">
            <i data-lucide="${isEdit ? "edit" : "plus-circle"}"></i>
            <span class="modal-title">${isEdit ? "Edit Teacher Profile" : "Register New Teacher"}</span>
          </div>
          <button class="modal-close" onclick="closeEditModal()">&times;</button>
        </div>
        <form id="teacher-form" style="display: flex; flex-direction: column; height: calc(100% - 70px);">
          <div class="modal-body" style="flex: 1; padding: 1.5rem; overflow-y: auto;">
            
            <div class="detail-section">
              <h4 class="detail-section-title">General Information</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Full Name</label>
                  <input type="text" id="tch-name" class="form-control" value="${isEdit ? teacher.name : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">CNIC Number</label>
                  <input type="text" id="tch-cnic" class="form-control" placeholder="13 digits" value="${isEdit ? teacher.cnic : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Contact Number</label>
                  <input type="text" id="tch-contact" class="form-control" value="${isEdit ? teacher.contactNo : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">School Assignment</label>
                  <select id="tch-school" class="form-control" required>
                    ${schools.map(s => `<option value="${s.schoolCode}" ${isEdit && teacher.schoolId === s.schoolCode ? "selected" : ""}>${s.name}</option>`).join("")}
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Qualifications</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Academic Qualification</label>
                  <select id="tch-qualification" class="form-control" required>
                    ${[
                      "Matric Science", "Matric Humanities", "Intermediate Science", "Intermediate Humanities", 
                      "14 years graduation", "16 years masters in science", "16 years masters in other subject", "MPhil", "PhD"
                    ].map(q => `<option value="${q}" ${isEdit && teacher.qualification === q ? "selected" : ""}>${q}</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Professional Qualification</label>
                  <select id="tch-prof-qualification" class="form-control" required>
                    ${["B.Ed", "M.Ed", "Certificate in ECE", "other teaching certification", "None"].map(pq => 
                      `<option value="${pq}" ${isEdit && teacher.professionalQualification === pq ? "selected" : ""}>${pq}</option>`
                    ).join("")}
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Employment & Trainings</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Date of Joining</label>
                  <input type="date" id="tch-joining" class="form-control" value="${isEdit ? teacher.dateOfJoining : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Employment Status</label>
                  <select id="tch-status" class="form-control" required>
                    <option value="Employed" ${isEdit && teacher.employmentStatus === "Employed" ? "selected" : ""}>Employed</option>
                    <option value="Resigned" ${isEdit && teacher.employmentStatus === "Resigned" ? "selected" : ""}>Resigned</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Last Training Taken</label>
                  <input type="date" id="tch-training-date" class="form-control" value="${isEdit ? teacher.lastTrainingTaken : ""}">
                </div>
                <div class="form-group">
                  <label class="form-label">No. of Trainings Attended</label>
                  <input type="number" id="tch-training-count" class="form-control" min="0" value="${isEdit ? teacher.noOfTrainingsAttended : 0}" required>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Technology Access</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Android Phone</label>
                  <select id="tch-android" class="form-control" required>
                    <option value="Yes" ${isEdit && teacher.androidPhone === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${isEdit && teacher.androidPhone === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Internet Access</label>
                  <select id="tch-internet" class="form-control" required>
                    <option value="Yes" ${isEdit && teacher.internetAccess === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${isEdit && teacher.internetAccess === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Bank Information</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Bank Name</label>
                  <input type="text" id="tch-bank" class="form-control" value="${isEdit ? teacher.bankName : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Bank Account No.</label>
                  <input type="text" id="tch-acc" class="form-control" value="${isEdit ? teacher.bankAccountNo : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">IBAN</label>
                  <input type="text" id="tch-iban" class="form-control" placeholder="PK73HABB..." value="${isEdit ? teacher.iban : ""}" required>
                </div>
              </div>
            </div>
            
          </div>
          <div class="form-actions-footer" style="padding: 1rem 1.5rem; background-color: var(--bg-app); border-top: 1px solid var(--border);">
            <button type="button" class="btn btn-secondary" onclick="closeEditModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Register Teacher"}</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("edit-modal-overlay");
  setTimeout(() => overlay.classList.add("active"), 10);
  if (window.lucide) window.lucide.createIcons();
  
  const form = document.getElementById("teacher-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const teachers = window.db.getTeachers();
    
    const fields = {
      name: document.getElementById("tch-name").value.trim(),
      cnic: document.getElementById("tch-cnic").value.trim(),
      contactNo: document.getElementById("tch-contact").value.trim(),
      schoolId: document.getElementById("tch-school").value,
      qualification: document.getElementById("tch-qualification").value,
      professionalQualification: document.getElementById("tch-prof-qualification").value,
      dateOfJoining: document.getElementById("tch-joining").value,
      employmentStatus: document.getElementById("tch-status").value,
      lastTrainingTaken: document.getElementById("tch-training-date").value,
      noOfTrainingsAttended: parseInt(document.getElementById("tch-training-count").value) || 0,
      androidPhone: document.getElementById("tch-android").value,
      internetAccess: document.getElementById("tch-internet").value,
      bankName: document.getElementById("tch-bank").value.trim(),
      bankAccountNo: document.getElementById("tch-acc").value.trim(),
      iban: document.getElementById("tch-iban").value.trim()
    };
    
    if (isEdit) {
      const idx = teachers.findIndex(t => t.teacherId === teacher.teacherId);
      if (idx !== -1) {
        teachers[idx] = { ...teachers[idx], ...fields };
        window.db.saveTeachers(teachers);
        showAlert("Teacher profile updated.");
      }
    } else {
      const nextIdNum = teachers.length + 1;
      const nextId = `TCH-${String(nextIdNum).padStart(3, "0")}`;
      teachers.push({ teacherId: nextId, ...fields });
      window.db.saveTeachers(teachers);
      showAlert("New teacher registered successfully.");
    }
    
    closeEditModal();
    renderTeachersTable();
  });
}

function deleteTeacherConfirm(teacherId) {
  const teacher = window.db.getTeachers().find(t => t.teacherId === teacherId);
  if (!teacher) return;
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay-center" id="delete-modal-overlay">
      <div class="modal-center">
        <div class="modal-header" style="background-color: var(--danger-light); color: var(--danger);">
          <div class="modal-title-wrapper">
            <i data-lucide="alert-triangle"></i>
            <span class="modal-title">Delete Teacher Profile</span>
          </div>
          <button class="modal-close" onclick="closeDeleteModal()" style="color: var(--danger);">&times;</button>
        </div>
        <div style="padding: 1.5rem;">
          <p style="margin-bottom: 1.5rem; font-size: 0.95rem;">
            Are you sure you want to delete the teacher profile for <strong>${teacher.name}</strong> (${teacher.teacherId})? 
            This will not delete assigned students but they will need a teacher re-assignment.
          </p>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
            <button class="btn btn-secondary" onclick="closeDeleteModal()">Cancel</button>
            <button class="btn btn-danger" onclick="executeDeleteTeacher('${teacher.teacherId}')">Delete Permanently</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("delete-modal-overlay");
  setTimeout(() => overlay.classList.add("active"), 10);
  if (window.lucide) window.lucide.createIcons();
}

function executeDeleteTeacher(teacherId) {
  window.db.deleteTeacher(teacherId);
  closeDeleteModal();
  renderTeachersTable();
  showAlert("Teacher profile deleted.", "danger");
}

// 8. SCHOOLS PAGE LISTING, VIEW, EDIT & DELETE (Admin Only)
function getSchoolsPageTemplate() {
  const state = tableStates.schools;
  return `
    <div class="section-card">
      <div class="section-header">
        <h3 class="section-title">Schools Database</h3>
        <button class="btn btn-primary" onclick="addSchoolDialog()">
          <i data-lucide="plus-circle"></i> Add School
        </button>
      </div>
      
      <div class="actions-bar">
        <div class="search-input-wrapper">
          <i data-lucide="search"></i>
          <input type="text" id="schools-search" class="search-input" placeholder="Search by School Code, Name, Region..." value="${state.search}">
        </div>
        ${getLimitSelectorHTML("schools")}
      </div>
      
      <div class="table-responsive">
        <table class="table-custom">
          <thead>
            <tr>
              ${getHeaderHTML("schools", "schoolCode", "School Code")}
              ${getHeaderHTML("schools", "name", "School Name")}
              ${getHeaderHTML("schools", "region", "Region")}
              ${getHeaderHTML("schools", "district", "District")}
              ${getHeaderHTML("schools", "schoolLevel", "School Level")}
              ${getHeaderHTML("schools", "schoolType", "School Type")}
              ${getHeaderHTML("schools", "schoolStatus", "School Status")}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="schools-table-body">
            <!-- Dynamic Content -->
          </tbody>
        </table>
      </div>
      
      <div class="pagination" id="schools-pagination"></div>
    </div>
  `;
}

function renderSchoolsTable() {
  const body = document.getElementById("schools-table-body");
  const pagination = document.getElementById("schools-pagination");
  if (!body || !pagination) return;
  
  // Save scroll positions
  const tableContainer = body.closest(".table-responsive");
  const tableScrollTop = tableContainer ? tableContainer.scrollTop : 0;
  const tableScrollLeft = tableContainer ? tableContainer.scrollLeft : 0;
  const pageScrollTop = window.scrollY || document.documentElement.scrollTop;
  
  const state = tableStates.schools;
  let schools = window.db.getSchools();
  
  if (state.search) {
    const q = state.search.toLowerCase();
    schools = schools.filter(s => 
      s.schoolCode.toLowerCase().includes(q) || 
      s.name.toLowerCase().includes(q) || 
      s.region.toLowerCase().includes(q) ||
      s.district.toLowerCase().includes(q)
    );
  }
  
  // Sort
  schools = sortDataset(schools, state.sortBy, state.sortOrder);
  
  const { pageData, startIndex, endIndex, total, totalPages } = getPageData(schools, state);
  
  let html = "";
  pageData.forEach(school => {
    const statusBadge = school.schoolStatus.toLowerCase() === "functional" ? "badge-success" : "badge-danger";
    
    html += `
      <tr>
        <td><strong>${school.schoolCode}</strong></td>
        <td>${school.name}</td>
        <td>${school.region}</td>
        <td>${school.district}</td>
        <td>${school.schoolLevel}</td>
        <td>${school.schoolType}</td>
        <td><span class="badge ${statusBadge}">${school.schoolStatus}</span></td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" onclick="viewSchoolDetails('${school.schoolCode}')" title="View details"><i data-lucide="eye"></i></button>
            <button class="btn-icon" onclick="editSchoolDetails('${school.schoolCode}')" title="Edit details"><i data-lucide="edit"></i></button>
            <button class="btn-icon btn-icon-danger" onclick="deleteSchoolConfirm('${school.schoolCode}')" title="Delete school"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      </tr>
    `;
  });
  
  if (total === 0) {
    html = `<tr><td colspan="8" style="text-align: center; padding: 2rem;">No schools registered.</td></tr>`;
  }
  body.innerHTML = html;
  
  pagination.innerHTML = renderPaginationHTML("schools", startIndex, endIndex, total, totalPages, state);
  
  // Restore scroll positions
  if (tableContainer) {
    tableContainer.scrollTop = tableScrollTop;
    tableContainer.scrollLeft = tableScrollLeft;
  }
  window.scrollTo(0, pageScrollTop);
  
  const prevBtn = document.getElementById("schools-prev-btn");
  const nextBtn = document.getElementById("schools-next-btn");
  if (prevBtn) prevBtn.addEventListener("click", () => { state.page--; renderSchoolsTable(); if (window.lucide) window.lucide.createIcons(); });
  if (nextBtn) nextBtn.addEventListener("click", () => { state.page++; renderSchoolsTable(); if (window.lucide) window.lucide.createIcons(); });
  
  if (window.lucide) window.lucide.createIcons();
  initFloatingScrollbars();
}

function bindSchoolsPageEvents() {
  const searchInput = document.getElementById("schools-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      tableStates.schools.search = e.target.value;
      tableStates.schools.page = 1;
      renderSchoolsTable();
    });
  }
  renderSchoolsTable();
}

// VIEW SCHOOL DETAILS MODAL/DRAWER
function viewSchoolDetails(schoolCode) {
  const school = window.db.getSchools().find(s => s.schoolCode === schoolCode);
  if (!school) return;
  const building = window.db.getBuildings().find(b => b.schoolId === schoolCode) || {};
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay" id="details-modal-overlay">
      <div class="modal-drawer">
        <div class="modal-header">
          <div class="modal-title-wrapper">
            <i data-lucide="school"></i>
            <span class="modal-title">School Profile Detail</span>
          </div>
          <button class="modal-close" onclick="closeDetailsModal()">&times;</button>
        </div>
        <div class="modal-body">
          <div class="detail-section">
            <h4 class="detail-section-title">General Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">School Name</span><span class="detail-value">${school.name}</span></div>
              <div class="detail-item"><span class="detail-label">Date of Establishment</span><span class="detail-value">${school.dateOfEstablishment || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">School Code</span><span class="detail-value">${school.schoolCode}</span></div>
              <div class="detail-item"><span class="detail-label">Region</span><span class="detail-value">${school.region}</span></div>
              <div class="detail-item"><span class="detail-label">District</span><span class="detail-value">${school.district}</span></div>
              <div class="detail-item"><span class="detail-label">Tehsil</span><span class="detail-value">${school.tehsil}</span></div>
              <div class="detail-item"><span class="detail-label">Union Council</span><span class="detail-value">${school.uc}</span></div>
              <div class="detail-item" style="grid-column: span 2;"><span class="detail-label">Complete Address</span><span class="detail-value">${school.completeAddress}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">School Profile Details</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">School Level</span><span class="detail-value">${school.schoolLevel}</span></div>
              <div class="detail-item"><span class="detail-label">School Type</span><span class="detail-value">${school.schoolType}</span></div>
              <div class="detail-item"><span class="detail-label">School Gender</span><span class="detail-value">${school.schoolGender}</span></div>
              <div class="detail-item"><span class="detail-label">School Status</span><span class="detail-value">${school.schoolStatus}</span></div>
              <div class="detail-item"><span class="detail-label">School Sign Board</span><span class="detail-value">${school.schoolSignBoard}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">People & Contacts</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Total Students</span><span class="detail-value">${school.totalStudents}</span></div>
              <div class="detail-item"><span class="detail-label">Total Teachers</span><span class="detail-value">${school.totalTeachers}</span></div>
              <div class="detail-item"><span class="detail-label">Head Teacher</span><span class="detail-value">${school.headTeacherName}</span></div>
              <div class="detail-item"><span class="detail-label">Head Contact No</span><span class="detail-value">${school.headTeacherContactNo}</span></div>
              <div class="detail-item"><span class="detail-label">School Contact No</span><span class="detail-value">${school.contactNo}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">GPS Coordinates</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Latitude</span><span class="detail-value">${school.coordinates?.lat || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Longitude</span><span class="detail-value">${school.coordinates?.long || "N/A"}</span></div>
            </div>
          </div>
          
          <div class="detail-section">
            <h4 class="detail-section-title">Building Information</h4>
            <div class="detail-grid">
              <div class="detail-item"><span class="detail-label">Building Type</span><span class="detail-value">${building.type || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Number of Rooms</span><span class="detail-value">${building.noOfRooms || 0}</span></div>
              <div class="detail-item"><span class="detail-label">Number of Washrooms</span><span class="detail-value">${building.noOfWashrooms || 0}</span></div>
              <div class="detail-item"><span class="detail-label">Drinking Water</span><span class="detail-value">${building.drinkingWater || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Electricity</span><span class="detail-value">${building.electricity || "N/A"}</span></div>
              <div class="detail-item"><span class="detail-label">Building Condition</span><span class="detail-value">${building.condition || "N/A"}</span></div>
              <div class="detail-item" style="grid-column: span 2;"><span class="detail-label">Specify (Condition Details)</span><span class="detail-value">${building.specify || "N/A"}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("details-modal-overlay");
  setTimeout(() => overlay.classList.add("active"), 10);
  if (window.lucide) window.lucide.createIcons();
}

// ADD/EDIT SCHOOL DIALOG
function addSchoolDialog() {
  renderSchoolFormModal(null);
}

function editSchoolDetails(schoolCode) {
  const school = window.db.getSchools().find(s => s.schoolCode === schoolCode);
  renderSchoolFormModal(school);
}

function renderSchoolFormModal(school = null) {
  const isEdit = !!school;
  const building = isEdit ? (window.db.getBuildings().find(b => b.schoolId === school.schoolCode) || {}) : {};
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay" id="edit-modal-overlay">
      <div class="modal-drawer" style="max-width: 650px;">
        <div class="modal-header">
          <div class="modal-title-wrapper">
            <i data-lucide="${isEdit ? "edit" : "plus-circle"}"></i>
            <span class="modal-title">${isEdit ? "Edit School Details" : "Register New School"}</span>
          </div>
          <button class="modal-close" onclick="closeEditModal()">&times;</button>
        </div>
        <form id="school-form" style="display: flex; flex-direction: column; height: calc(100% - 70px);">
          <div class="modal-body" style="flex: 1; padding: 1.5rem; overflow-y: auto;">
            
            <div class="detail-section">
              <h4 class="detail-section-title">General Information</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">School Name</label>
                  <input type="text" id="sch-name" class="form-control" value="${isEdit ? school.name : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Date of Establishment</label>
                  <input type="date" id="sch-established" class="form-control" value="${isEdit ? school.dateOfEstablishment || "" : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Region</label>
                  <select id="sch-region" class="form-control" required>
                    <option value="Islamabad capital Territory" ${isEdit && school.region === "Islamabad capital Territory" ? "selected" : ""}>Islamabad Capital Territory</option>
                    <option value="GB" ${isEdit && school.region === "GB" ? "selected" : ""}>Gilgit Baltistan (GB)</option>
                    <option value="AJK" ${isEdit && school.region === "AJK" ? "selected" : ""}>Azad Jammu & Kashmir (AJK)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">District</label>
                  <input type="text" id="sch-district" class="form-control" value="${isEdit ? school.district : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Tehsil</label>
                  <input type="text" id="sch-tehsil" class="form-control" value="${isEdit ? school.tehsil : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Union Council UC#</label>
                  <input type="text" id="sch-uc" class="form-control" value="${isEdit ? school.uc : ""}" required>
                </div>
                <div class="form-group" style="grid-column: span 2;">
                  <label class="form-label">Complete Address</label>
                  <input type="text" id="sch-address" class="form-control" value="${isEdit ? school.completeAddress : ""}" required>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">School Structure</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">School Level</label>
                  <select id="sch-level" class="form-control" required>
                    <option value="Primary" ${isEdit && school.schoolLevel === "Primary" ? "selected" : ""}>Primary</option>
                    <option value="Middle" ${isEdit && school.schoolLevel === "Middle" ? "selected" : ""}>Middle</option>
                    <option value="Secondary" ${isEdit && school.schoolLevel === "Secondary" ? "selected" : ""}>Secondary</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">School Type</label>
                  <select id="sch-type" class="form-control" required>
                    <option value="Community School" ${isEdit && school.schoolType === "Community School" ? "selected" : ""}>Community School</option>
                    <option value="Non-Formal" ${isEdit && school.schoolType === "Non-Formal" ? "selected" : ""}>Non-Formal</option>
                    <option value="Adult Literacy" ${isEdit && school.schoolType === "Adult Literacy" ? "selected" : ""}>Adult Literacy</option>
                    <option value="Non-Formal (Accelerated Learning Center)" ${isEdit && school.schoolType === "Non-Formal (Accelerated Learning Center)" ? "selected" : ""}>Non-Formal (ALC)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Gender Type</label>
                  <select id="sch-gender" class="form-control" required>
                    <option value="Co-Education" ${isEdit && school.schoolGender === "Co-Education" ? "selected" : ""}>Co-Education</option>
                    <option value="Male" ${isEdit && school.schoolGender === "Male" ? "selected" : ""}>Male Only</option>
                    <option value="Female" ${isEdit && school.schoolGender === "Female" ? "selected" : ""}>Female Only</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">School Status</label>
                  <select id="sch-status" class="form-control" required>
                    <option value="Functional" ${isEdit && school.schoolStatus === "Functional" ? "selected" : ""}>Functional</option>
                    <option value="Non functional" ${isEdit && school.schoolStatus === "Non functional" ? "selected" : ""}>Non-Functional</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">School Sign Board</label>
                  <select id="sch-board" class="form-control" required>
                    <option value="Yes" ${isEdit && school.schoolSignBoard === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${isEdit && school.schoolSignBoard === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">School Contact</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">School Contact No.</label>
                  <input type="text" id="sch-contact" class="form-control" value="${isEdit ? school.contactNo : ""}" required>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">GPS Location</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Latitude</label>
                  <input type="number" id="sch-lat" step="any" class="form-control" value="${isEdit ? school.coordinates?.lat : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Longitude</label>
                  <input type="number" id="sch-long" step="any" class="form-control" value="${isEdit ? school.coordinates?.long : ""}" required>
                </div>
              </div>
            </div>
            
            <div class="detail-section">
              <h4 class="detail-section-title">Building Information</h4>
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Building Type</label>
                  <select id="bld-type" class="form-control" required>
                    <option value="Rented" ${isEdit && building.type === "Rented" ? "selected" : ""}>Rented</option>
                    <option value="Community" ${isEdit && building.type === "Community" ? "selected" : ""}>Community</option>
                    <option value="Own House" ${isEdit && building.type === "Own House" ? "selected" : ""}>Own House</option>
                    <option value="NEF Building" ${isEdit && building.type === "NEF Building" ? "selected" : ""}>NEF Building</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Number of Rooms</label>
                  <input type="number" id="bld-rooms" class="form-control" min="0" value="${isEdit ? building.noOfRooms : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Number of Washrooms</label>
                  <input type="number" id="bld-washrooms" class="form-control" min="0" value="${isEdit ? building.noOfWashrooms : ""}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Drinking Water Source</label>
                  <select id="bld-water" class="form-control" required>
                    <option value="Yes" ${isEdit && building.drinkingWater === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${isEdit && building.drinkingWater === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Electricity Connection</label>
                  <select id="bld-electricity" class="form-control" required>
                    <option value="Yes" ${isEdit && building.electricity === "Yes" ? "selected" : ""}>Yes</option>
                    <option value="No" ${isEdit && building.electricity === "No" ? "selected" : ""}>No</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Building Condition</label>
                  <select id="bld-condition" class="form-control" required>
                    <option value="Satisfactory" ${isEdit && building.condition === "Satisfactory" ? "selected" : ""}>Satisfactory</option>
                    <option value="Required renovation" ${isEdit && building.condition === "Required renovation" ? "selected" : ""}>Required Renovation</option>
                    <option value="Required white wash" ${isEdit && building.condition === "Required white wash" ? "selected" : ""}>Required White Wash</option>
                  </select>
                </div>
                <div class="form-group" style="grid-column: span 2;">
                  <label class="form-label">Condition Specify</label>
                  <input type="text" id="bld-specify" class="form-control" value="${isEdit ? building.specify : ""}">
                </div>
              </div>
            </div>
            
          </div>
          <div class="form-actions-footer" style="padding: 1rem 1.5rem; background-color: var(--bg-app); border-top: 1px solid var(--border);">
            <button type="button" class="btn btn-secondary" onclick="closeEditModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Register School"}</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("edit-modal-overlay");
  setTimeout(() => overlay.classList.add("active"), 10);
  if (window.lucide) window.lucide.createIcons();
  
  const form = document.getElementById("school-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const schools = window.db.getSchools();
    const buildings = window.db.getBuildings();
    
    const schoolFields = {
      name: document.getElementById("sch-name").value.trim(),
      dateOfEstablishment: document.getElementById("sch-established").value,
      region: document.getElementById("sch-region").value,
      district: document.getElementById("sch-district").value.trim(),
      tehsil: document.getElementById("sch-tehsil").value.trim(),
      uc: document.getElementById("sch-uc").value.trim(),
      completeAddress: document.getElementById("sch-address").value.trim(),
      schoolLevel: document.getElementById("sch-level").value,
      schoolType: document.getElementById("sch-type").value,
      schoolGender: document.getElementById("sch-gender").value,
      schoolStatus: document.getElementById("sch-status").value,
      schoolSignBoard: document.getElementById("sch-board").value,
      headTeacherName: isEdit ? school.headTeacherName : "",
      headTeacherContactNo: isEdit ? school.headTeacherContactNo : "",
      contactNo: document.getElementById("sch-contact").value.trim(),
      coordinates: {
        lat: parseFloat(document.getElementById("sch-lat").value) || 0,
        long: parseFloat(document.getElementById("sch-long").value) || 0
      }
    };
    
    let schoolCode = isEdit ? school.schoolCode : `SCH-${String(schools.length + 1).padStart(3, "0")}`;
    let buildingId = isEdit ? school.buildingId : `BLD-${String(buildings.length + 1).padStart(3, "0")}`;
    
    const buildingFields = {
      buildingId: buildingId,
      type: document.getElementById("bld-type").value,
      noOfRooms: parseInt(document.getElementById("bld-rooms").value) || 0,
      noOfWashrooms: parseInt(document.getElementById("bld-washrooms").value) || 0,
      drinkingWater: document.getElementById("bld-water").value,
      electricity: document.getElementById("bld-electricity").value,
      condition: document.getElementById("bld-condition").value,
      specify: document.getElementById("bld-specify").value.trim(),
      schoolId: schoolCode
    };
    
    if (isEdit) {
      const idx = schools.findIndex(s => s.schoolCode === schoolCode);
      if (idx !== -1) {
        schools[idx] = { ...schools[idx], ...schoolFields };
        window.db.saveSchools(schools);
      }
      
      const bIdx = buildings.findIndex(b => b.buildingId === buildingId);
      if (bIdx !== -1) {
        buildings[bIdx] = buildingFields;
      } else {
        buildings.push(buildingFields);
      }
      window.db.saveBuildings(buildings);
      showAlert("School data updated.");
    } else {
      const newSchool = {
        schoolCode: schoolCode,
        buildingId: buildingId,
        totalStudents: 0,
        totalTeachers: 0,
        ...schoolFields
      };
      schools.push(newSchool);
      window.db.saveSchools(schools);
      
      buildings.push(buildingFields);
      window.db.saveBuildings(buildings);
      
      showAlert("New school registered successfully.");
    }
    
    closeEditModal();
    renderSchoolsTable();
  });
}

function deleteSchoolConfirm(schoolCode) {
  const school = window.db.getSchools().find(s => s.schoolCode === schoolCode);
  if (!school) return;
  
  const modalContainer = document.getElementById("modal-container");
  if (!modalContainer) return;
  
  modalContainer.innerHTML = `
    <div class="modal-overlay-center" id="delete-modal-overlay">
      <div class="modal-center">
        <div class="modal-header" style="background-color: var(--danger-light); color: var(--danger);">
          <div class="modal-title-wrapper">
            <i data-lucide="alert-triangle"></i>
            <span class="modal-title">Delete School Record</span>
          </div>
          <button class="modal-close" onclick="closeDeleteModal()" style="color: var(--danger);">&times;</button>
        </div>
        <div style="padding: 1.5rem;">
          <p style="margin-bottom: 1.5rem; font-size: 0.95rem;">
            Are you sure you want to delete <strong>${school.name}</strong>? 
            This will also delete the associated school building records.
          </p>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
            <button class="btn btn-secondary" onclick="closeDeleteModal()">Cancel</button>
            <button class="btn btn-danger" onclick="executeDeleteSchool('${school.schoolCode}')">Delete Permanently</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const overlay = document.getElementById("delete-modal-overlay");
  setTimeout(() => overlay.classList.add("active"), 10);
  if (window.lucide) window.lucide.createIcons();
}

function executeDeleteSchool(schoolCode) {
  window.db.deleteSchool(schoolCode);
  closeDeleteModal();
  renderSchoolsTable();
  showAlert("School deleted.", "danger");
}

// 9. ENROLL STUDENT FORM (MULTI-STEP)
let enrollCurrentStep = 1;
function getEnrollStudentTemplate() {
  const schools = window.db.getSchools();
  const teachers = window.db.getTeachers();
  const isAdmin = currentUser.role === "Admin";
  
  enrollCurrentStep = 1; // reset step
  
  let schoolFieldHTML = "";
  let teacherFieldHTML = "";
  
  if (isAdmin) {
    schoolFieldHTML = `
      <div class="form-group">
        <label class="form-label">School Name</label>
        <select id="enr-school" class="form-control" required>
          ${schools.map(s => `<option value="${s.name}">${s.name}</option>`).join("")}
        </select>
      </div>
    `;
    teacherFieldHTML = `
      <div class="form-group">
        <label class="form-label">Teacher In-Charge</label>
        <select id="enr-teacher" class="form-control" required>
          ${teachers.map(t => `<option value="${t.teacherId}">${t.name}</option>`).join("")}
        </select>
      </div>
    `;
  } else {
    const activeTeacher = teachers.find(t => t.teacherId === currentUser.teacherId);
    const teacherSchool = schools.find(s => s.schoolCode === activeTeacher?.schoolId);
    const schoolName = teacherSchool ? teacherSchool.name : "";
    
    schoolFieldHTML = `
      <div class="form-group">
        <label class="form-label">School Name</label>
        <input type="text" class="form-control" value="${schoolName}" readonly>
        <select id="enr-school" class="form-control" style="display:none;" required>
          <option value="${schoolName}" selected>${schoolName}</option>
        </select>
      </div>
    `;
    // Teachers must never manually choose the Teacher ID when enrolling a student.
    // The Teacher field should be hidden for teachers and automatically assigned using the logged-in teacher's account.
    teacherFieldHTML = `
      <input type="hidden" id="enr-teacher" value="${currentUser.teacherId}">
    `;
  }
  
  return `
    <div class="section-card form-card">
      <div class="section-header">
        <h3 class="section-title">New Student Enrollment Form</h3>
      </div>
      
      <!-- Multi-step Form Wizard tabs -->
      <div class="form-step-header">
        <div class="step-indicator active" id="step-ind-1" onclick="switchEnrollStep(1)">1. Student Information</div>
        <div class="step-indicator" id="step-ind-2" onclick="switchEnrollStep(2)">2. Guardian Information</div>
      </div>
      
      <form id="enrollment-form">
        <!-- Section 1 - Student Information -->
        <div class="form-step-container" id="enroll-step-1">
          <h4 class="form-section-title">Personal Details</h4>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input type="text" id="enr-name" class="form-control" placeholder="Ali Raza" required>
            </div>
            <div class="form-group">
              <label class="form-label">B-Form Number</label>
              <input type="text" id="enr-bform" class="form-control" placeholder="13 digit unique number" required>
            </div>
            <div class="form-group">
              <label class="form-label">Date of Birth</label>
              <input type="date" id="enr-dob" class="form-control" required>
            </div>
            <div class="form-group">
              <label class="form-label">Gender</label>
              <select id="enr-gender" class="form-control" required>
                <option value="Male" selected>Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>
          
          <h4 class="form-section-title">School Placement</h4>
          <div class="form-grid">
            ${schoolFieldHTML}
            <div class="form-group">
              <label class="form-label">Class</label>
              <select id="enr-class" class="form-control" required>
                <option value="Prep" selected>Prep</option>
                <option value="Grade 1">Grade 1</option>
                <option value="Grade 2">Grade 2</option>
                <option value="Grade 3">Grade 3</option>
                <option value="Grade 4">Grade 4</option>
                <option value="Grade 5">Grade 5</option>
              </select>
            </div>
            ${teacherFieldHTML}
            <div class="form-group">
              <label class="form-label">Admission Date</label>
              <input type="date" id="enr-admdate" class="form-control" value="${new Date().toISOString().split("T")[0]}" required>
            </div>
          </div>
          
          <h4 class="form-section-title">Demographics & House Context</h4>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Orphan Status</label>
              <select id="enr-orphan" class="form-control">
                <option value="No" selected>No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Disability</label>
              <select id="enr-disability" class="form-control" onchange="toggleDisabilitySelect()">
                <option value="No" selected>No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Disability Type (If any)</label>
              <select id="enr-specify" class="form-control" disabled>
                <option value="None" selected>None</option>
                <option value="Physical">Physical</option>
                <option value="Mental">Mental</option>
                <option value="Hearing">Hearing</option>
                <option value="Visual">Visual</option>
                <option value="Speech">Speech</option>
                <option value="Intellectual">Intellectual</option>
                <option value="Multiple">Multiple</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Refugee</label>
              <select id="enr-refugee" class="form-control">
                <option value="No" selected>No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Child In Labor (Leave empty if none)</label>
              <input type="text" id="enr-labor" class="form-control" placeholder="e.g. workshop assistant">
            </div>
            <div class="form-group">
              <label class="form-label">Mother Tongue</label>
              <select id="enr-tongue" class="form-control">
                <option value="Urdu" selected>Urdu</option>
                <option value="Pashto">Pashto</option>
                <option value="Punjabi">Punjabi</option>
                <option value="Sindhi">Sindhi</option>
                <option value="Balochi">Balochi</option>
                <option value="Saraiki">Saraiki</option>
                <option value="Hindko">Hindko</option>
                <option value="Brahui">Brahui</option>
                <option value="Shina">Shina</option>
                <option value="Kashmiri">Kashmiri</option>
                <option value="English">English</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Can Speak & Understand Urdu</label>
              <select id="enr-urdu" class="form-control">
                <option value="Yes" selected>Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Citizenship</label>
              <select id="enr-citizenship" class="form-control">
                <option value="Pakistani" selected>Pakistani</option>
                <option value="Refugee">Refugee</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Residency Status</label>
              <select id="enr-residency" class="form-control">
                <option value="Permanent" selected>Permanent</option>
                <option value="Temporary">Temporary</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">House Ownership</label>
              <select id="enr-house" class="form-control">
                <option value="Owned" selected>Owned</option>
                <option value="Rented">Rented</option>
              </select>
            </div>
          </div>
          
          <div class="form-actions-footer">
            <div></div>
            <button type="button" class="btn btn-primary" onclick="switchEnrollStep(2)">
              Continue <i data-lucide="arrow-right"></i>
            </button>
          </div>
        </div>
        
        <!-- Section 2 - Guardian Information -->
        <div class="form-step-container" id="enroll-step-2" style="display: none;">
          <h4 class="form-section-title">Guardian Information</h4>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Guardian Name</label>
              <input type="text" id="enr-grd-name" class="form-control" placeholder="Father or Mother name" required>
            </div>
            <div class="form-group">
              <label class="form-label">CNIC Number</label>
              <input type="text" id="enr-grd-cnic" class="form-control" placeholder="13 digits CNIC" required>
            </div>
            <div class="form-group">
              <label class="form-label">Contact Number</label>
              <input type="text" id="enr-grd-contact" class="form-control" placeholder="0300-1234567" required>
            </div>
            <div class="form-group">
              <label class="form-label">Occupation</label>
              <input type="text" id="enr-grd-occupation" class="form-control" placeholder="Shopkeeper, Farmer, etc." required>
            </div>
          </div>
          
          <div class="form-actions-footer">
            <button type="button" class="btn btn-secondary" onclick="switchEnrollStep(1)">
              <i data-lucide="arrow-left"></i> Back
            </button>
            <button type="submit" class="btn btn-primary">
              <i data-lucide="user-check"></i> Enroll Student
            </button>
          </div>
        </div>
      </form>
    </div>
  `;
}

function isAdmin() {
  return currentUser && currentUser.role === "Admin";
}

function toggleDisabilitySelect() {
  const disability = document.getElementById("enr-disability").value;
  const specSelect = document.getElementById("enr-specify");
  if (!specSelect) return;
  
  if (disability === "Yes") {
    specSelect.removeAttribute("disabled");
  } else {
    specSelect.value = "None";
    specSelect.setAttribute("disabled", "true");
  }
}

// Global scope helper for disability select toggle in templates
window.toggleDisabilitySelect = toggleDisabilitySelect;

function switchEnrollStep(step) {
  const step1 = document.getElementById("enroll-step-1");
  const step2 = document.getElementById("enroll-step-2");
  const ind1 = document.getElementById("step-ind-1");
  const ind2 = document.getElementById("step-ind-2");
  
  if (!step1 || !step2) return;
  
  // Basic validation before going to step 2
  if (step === 2 && enrollCurrentStep === 1) {
    const requiredInputs = step1.querySelectorAll("[required]");
    let valid = true;
    requiredInputs.forEach(input => {
      if (!input.value.trim()) {
        valid = false;
        input.style.borderColor = "var(--danger)";
      } else {
        input.style.borderColor = "var(--border)";
      }
    });
    
    if (!valid) {
      alert("Please fill in all required fields on this page first.");
      return;
    }
  }
  
  enrollCurrentStep = step;
  if (step === 1) {
    step1.style.display = "block";
    step2.style.display = "none";
    ind1.classList.add("active");
    ind2.classList.remove("active");
  } else {
    step1.style.display = "none";
    step2.style.display = "block";
    ind1.classList.remove("active");
    ind2.classList.add("active");
    ind1.classList.add("completed");
  }
  
  if (window.lucide) window.lucide.createIcons();
}

window.switchEnrollStep = switchEnrollStep;

function bindEnrollStudentEvents() {
  const form = document.getElementById("enrollment-form");
  if (!form) return;
  
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const students = window.db.getStudents();
    const guardians = window.db.getGuardians();
    
    // Auto Generate IDs
    const nextStdId = `STD-${String(students.length + 1).padStart(3, "0")}`;
    const nextGrdId = `GRD-${String(guardians.length + 1).padStart(3, "0")}`;
    
    const dob = document.getElementById("enr-dob").value;
    const age = calculateAge(dob);
    
    // Guardian details
    const newGuardian = {
      guardianId: nextGrdId,
      name: document.getElementById("enr-grd-name").value.trim(),
      cnic: document.getElementById("enr-grd-cnic").value.trim(),
      contactNo: document.getElementById("enr-grd-contact").value.trim(),
      occupation: document.getElementById("enr-grd-occupation").value.trim()
    };
    
    // Student Details
    const newStudent = {
      studentId: nextStdId,
      name: document.getElementById("enr-name").value.trim(),
      bFormNumber: document.getElementById("enr-bform").value.trim(),
      dateOfBirth: dob,
      age: age,
      teacherId: document.getElementById("enr-teacher").value,
      schoolName: document.getElementById("enr-school").value,
      class: document.getElementById("enr-class").value.trim(),
      dateOfAdmission: document.getElementById("enr-admdate").value,
      gender: document.getElementById("enr-gender").value,
      orphan: document.getElementById("enr-orphan").value,
      disability: document.getElementById("enr-disability").value,
      specify: document.getElementById("enr-specify").value,
      passOutDate: "",
      result: "Pass", // Default result
      refugee: document.getElementById("enr-refugee").value,
      childInLabor: document.getElementById("enr-labor").value.trim() || "None",
      motherTongue: document.getElementById("enr-tongue").value,
      canUnderstandUrdu: document.getElementById("enr-urdu").value,
      citizenship: document.getElementById("enr-citizenship").value,
      residencyStatus: document.getElementById("enr-residency").value,
      house: document.getElementById("enr-house").value,
      guardianId: nextGrdId
    };
    
    // Save to Local DB
    guardians.push(newGuardian);
    window.db.saveGuardians(guardians);
    
    students.push(newStudent);
    window.db.saveStudents(students);
    
    // Auto update school enrollment counts
    const schools = window.db.getSchools();
    const schoolIdx = schools.findIndex(s => s.name === newStudent.schoolName);
    if (schoolIdx !== -1) {
      schools[schoolIdx].totalStudents = (schools[schoolIdx].totalStudents || 0) + 1;
      window.db.saveSchools(schools);
    }
    
    showAlert(`Student ${newStudent.name} enrolled successfully with ID ${newStudent.studentId}!`);
    
    // Redirect to Students Database Page
    setTimeout(() => {
      if (currentUser.role === "Admin") {
        window.location.hash = "#admin-students";
      } else {
        window.location.hash = "#teacher-students";
      }
    }, 1000);
  });
}

// 10. PROFILE VIEW & EDITING
function getProfileTemplate() {
  const isAdmin = currentUser.role === "Admin";
  let html = "";
  
  if (isAdmin) {
    html = `
      <div class="profile-card">
        <div class="profile-avatar-large">
          ${currentUser.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
        </div>
        <h3 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 0.25rem;">${currentUser.name}</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.5rem;">${currentUser.role} Account</p>
        
        <div class="profile-details-list">
          <div style="display:flex; justify-content:space-between; font-size:0.95rem;">
            <span style="color: var(--text-secondary); font-weight: 500;">Email Address</span>
            <strong style="color: var(--text-primary);">${currentUser.email}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.95rem;">
            <span style="color: var(--text-secondary); font-weight: 500;">User Role</span>
            <strong style="color: var(--text-primary);">${currentUser.role}</strong>
          </div>
        </div>
        
        <button class="btn btn-primary" id="edit-profile-btn">
          <i data-lucide="edit"></i> Edit Profile Details
        </button>
      </div>
    `;
  } else {
    const teacher = window.db.getTeachers().find(t => t.teacherId === currentUser.teacherId) || {};
    const school = window.db.getSchools().find(s => s.schoolCode === teacher.schoolId) || {};
    
    html = `
      <div class="profile-card" style="max-width: 800px; text-align: left;">
        <div style="text-align: center; margin-bottom: 2rem;">
          <div class="profile-avatar-large">
            ${currentUser.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
          </div>
          <h3 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 0.25rem;">${currentUser.name}</h3>
          <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.5rem;">Teacher Account (ID: ${teacher.teacherId || "N/A"})</p>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">Account Security</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Email Address</span><span class="detail-value">${currentUser.email}</span></div>
            <div class="detail-item"><span class="detail-label">Portal Access Role</span><span class="detail-value">${currentUser.role}</span></div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">General Teacher Profile</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Full Name</span><span class="detail-value">${teacher.name || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">CNIC Number</span><span class="detail-value">${teacher.cnic || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">Contact Number</span><span class="detail-value">${teacher.contactNo || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">School Assignment</span><span class="detail-value">${school.name || "N/A"} (${teacher.schoolId || "N/A"})</span></div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">Qualifications & Employment</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Qualification</span><span class="detail-value">${teacher.qualification || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">Professional Qualification</span><span class="detail-value">${teacher.professionalQualification || "None"}</span></div>
            <div class="detail-item"><span class="detail-label">Date Joined</span><span class="detail-value">${teacher.dateOfJoining || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">Employment Status</span><span class="detail-value">${teacher.employmentStatus || "N/A"}</span></div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">Training & Tech Access</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Last Training Taken</span><span class="detail-value">${teacher.lastTrainingTaken || "No trainings taken"}</span></div>
            <div class="detail-item"><span class="detail-label">No. of Trainings Attended</span><span class="detail-value">${teacher.noOfTrainingsAttended || 0}</span></div>
            <div class="detail-item"><span class="detail-label">Android Phone Access</span><span class="detail-value">${teacher.androidPhone || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">Internet Access</span><span class="detail-value">${teacher.internetAccess || "N/A"}</span></div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">Bank Information</h4>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Bank Name</span><span class="detail-value">${teacher.bankName || "N/A"}</span></div>
            <div class="detail-item"><span class="detail-label">Bank Account No</span><span class="detail-value">${teacher.bankAccountNo || "N/A"}</span></div>
            <div class="detail-item" style="grid-column: span 2;"><span class="detail-label">IBAN</span><span class="detail-value">${teacher.iban || "N/A"}</span></div>
          </div>
        </div>

        <div style="text-align: center; margin-top: 2rem;">
          <button class="btn btn-primary" id="edit-profile-btn">
            <i data-lucide="edit"></i> Edit Profile Details
          </button>
        </div>
      </div>
    `;
  }
  
  return html;
}

function bindProfileEvents() {
  const btn = document.getElementById("edit-profile-btn");
  if (!btn) return;
  
  btn.addEventListener("click", () => {
    const modalContainer = document.getElementById("modal-container");
    if (!modalContainer) return;
    
    const isAdmin = currentUser.role === "Admin";
    let teacher = null;
    let schools = [];
    
    if (!isAdmin) {
      teacher = window.db.getTeachers().find(t => t.teacherId === currentUser.teacherId) || {};
      schools = window.db.getSchools();
    }
    
    modalContainer.innerHTML = `
      <div class="modal-overlay" id="profile-modal-overlay">
        <div class="modal-drawer" style="max-width: ${isAdmin ? "500px" : "650px"};">
          <div class="modal-header">
            <div class="modal-title-wrapper">
              <i data-lucide="user"></i>
              <span class="modal-title">Edit Profile & Account Details</span>
            </div>
            <button class="modal-close" onclick="closeProfileModal()">&times;</button>
          </div>
          <form id="edit-profile-form" style="display: flex; flex-direction: column; height: calc(100% - 70px);">
            <div class="modal-body" style="flex: 1; padding: 1.5rem; overflow-y: auto;">
              
              <div class="detail-section">
                <h4 class="detail-section-title">Account Security</h4>
                <div class="form-grid">
                  <div class="form-group">
                    <label class="form-label">Full Name</label>
                    <input type="text" id="prof-name" class="form-control" value="${currentUser.name}" required>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Email Address</label>
                    <input type="email" id="prof-email" class="form-control" value="${currentUser.email}" required>
                  </div>
                  <div class="form-group" style="grid-column: span 2;">
                    <label class="form-label">New Password (leave empty to keep current)</label>
                    <input type="password" id="prof-pass" class="form-control" placeholder="••••••••">
                  </div>
                </div>
              </div>
              
              ${!isAdmin ? `
              <div class="detail-section">
                <h4 class="detail-section-title">General Teacher Profile</h4>
                <div class="form-grid">
                  <div class="form-group">
                    <label class="form-label">CNIC Number</label>
                    <input type="text" id="prof-cnic" class="form-control" value="${teacher.cnic || ""}" required>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Contact Number</label>
                    <input type="text" id="prof-contact" class="form-control" value="${teacher.contactNo || ""}" required>
                  </div>
                  <div class="form-group" style="grid-column: span 2; margin-bottom: 1rem;">
                    <label class="form-label">School Assignment</label>
                    <select id="prof-school" class="form-control" required>
                      ${schools.map(s => `<option value="${s.schoolCode}" ${teacher.schoolId === s.schoolCode ? "selected" : ""}>${s.name}</option>`).join("")}
                    </select>
                  </div>
                </div>
              </div>
              
              <div class="detail-section">
                <h4 class="detail-section-title">Qualifications & Employment</h4>
                <div class="form-grid">
                  <div class="form-group">
                    <label class="form-label">Academic Qualification</label>
                    <select id="prof-qualification" class="form-control" required>
                      ${[
                        "Matric Science", "Matric Humanities", "Intermediate Science", "Intermediate Humanities", 
                        "14 years graduation", "16 years masters in science", "16 years masters in other subject", "MPhil", "PhD"
                      ].map(q => `<option value="${q}" ${teacher.qualification === q ? "selected" : ""}>${q}</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Professional Qualification</label>
                    <select id="prof-prof-qualification" class="form-control" required>
                      ${["B.Ed", "M.Ed", "Certificate in ECE", "other teaching certification", "None"].map(pq => 
                        `<option value="${pq}" ${teacher.professionalQualification === pq ? "selected" : ""}>${pq}</option>`
                      ).join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Date of Joining</label>
                    <input type="date" id="prof-joining" class="form-control" value="${teacher.dateOfJoining || ""}" required>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Employment Status</label>
                    <select id="prof-status" class="form-control" required>
                      <option value="Employed" ${teacher.employmentStatus === "Employed" ? "selected" : ""}>Employed</option>
                      <option value="Resigned" ${teacher.employmentStatus === "Resigned" ? "selected" : ""}>Resigned</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div class="detail-section">
                <h4 class="detail-section-title">Trainings & Tech Access</h4>
                <div class="form-grid">
                  <div class="form-group">
                    <label class="form-label">Last Training Taken</label>
                    <input type="date" id="prof-training-date" class="form-control" value="${teacher.lastTrainingTaken || ""}">
                  </div>
                  <div class="form-group">
                    <label class="form-label">No. of Trainings Attended</label>
                    <input type="number" id="prof-training-count" class="form-control" min="0" value="${teacher.noOfTrainingsAttended || 0}" required>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Android Phone</label>
                    <select id="prof-android" class="form-control" required>
                      <option value="Yes" ${teacher.androidPhone === "Yes" ? "selected" : ""}>Yes</option>
                      <option value="No" ${teacher.androidPhone === "No" ? "selected" : ""}>No</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Internet Access</label>
                    <select id="prof-internet" class="form-control" required>
                      <option value="Yes" ${teacher.internetAccess === "Yes" ? "selected" : ""}>Yes</option>
                      <option value="No" ${teacher.internetAccess === "No" ? "selected" : ""}>No</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div class="detail-section">
                <h4 class="detail-section-title">Bank Details</h4>
                <div class="form-grid">
                  <div class="form-group">
                    <label class="form-label">Bank Name</label>
                    <input type="text" id="prof-bank" class="form-control" value="${teacher.bankName || ""}" required>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Bank Account No.</label>
                    <input type="text" id="prof-acc" class="form-control" value="${teacher.bankAccountNo || ""}" required>
                  </div>
                  <div class="form-group" style="grid-column: span 2;">
                    <label class="form-label">IBAN</label>
                    <input type="text" id="prof-iban" class="form-control" value="${teacher.iban || ""}" required>
                  </div>
                </div>
              </div>
              ` : ""}
              
            </div>
            <div class="form-actions-footer" style="padding: 1rem 1.5rem; background-color: var(--bg-app); border-top: 1px solid var(--border);">
              <button type="button" class="btn btn-secondary" onclick="closeProfileModal()">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Profile</button>
            </div>
          </form>
        </div>
      </div>
    `;
    
    const overlay = document.getElementById("profile-modal-overlay");
    setTimeout(() => overlay.classList.add("active"), 10);
    if (window.lucide) window.lucide.createIcons();
    
    const form = document.getElementById("edit-profile-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      
      const users = window.db.getUsers();
      const idx = users.findIndex(u => u.email === currentUser.email);
      if (idx === -1) return;
      
      const newName = document.getElementById("prof-name").value.trim();
      const newEmail = document.getElementById("prof-email").value.trim();
      const newPass = document.getElementById("prof-pass").value;
      
      // Update User
      users[idx].name = newName;
      users[idx].email = newEmail;
      if (newPass) users[idx].password = newPass;
      
      window.db.saveUsers(users);
      
      // Update Teacher if not admin
      if (!isAdmin) {
        const teachers = window.db.getTeachers();
        const tIdx = teachers.findIndex(t => t.teacherId === currentUser.teacherId);
        if (tIdx !== -1) {
          teachers[tIdx] = {
            ...teachers[tIdx],
            name: newName, // Sync name
            cnic: document.getElementById("prof-cnic").value.trim(),
            contactNo: document.getElementById("prof-contact").value.trim(),
            schoolId: document.getElementById("prof-school").value,
            qualification: document.getElementById("prof-qualification").value,
            professionalQualification: document.getElementById("prof-prof-qualification").value,
            dateOfJoining: document.getElementById("prof-joining").value,
            employmentStatus: document.getElementById("prof-status").value,
            lastTrainingTaken: document.getElementById("prof-training-date").value,
            noOfTrainingsAttended: parseInt(document.getElementById("prof-training-count").value) || 0,
            androidPhone: document.getElementById("prof-android").value,
            internetAccess: document.getElementById("prof-internet").value,
            bankName: document.getElementById("prof-bank").value.trim(),
            bankAccountNo: document.getElementById("prof-acc").value.trim(),
            iban: document.getElementById("prof-iban").value.trim()
          };
          window.db.saveTeachers(teachers);
        }
      }
      
      // Update current session user details
      currentUser.name = newName;
      currentUser.email = newEmail;
      if (newPass) currentUser.password = newPass;
      localStorage.setItem("nef_current_user", JSON.stringify(currentUser));
      
      closeProfileModal();
      renderApp(); // Full refresh of layout
      showAlert("Profile settings saved successfully!");
    });
  });
}

function closeProfileModal() {
  const overlay = document.getElementById("profile-modal-overlay");
  if (overlay) {
    overlay.classList.remove("active");
    setTimeout(() => overlay.remove(), 200);
  }
}

// 11. TEACHER DASHBOARD VIEW
function getTeacherDashboardTemplate() {
  if (!currentUser || !currentUser.teacherId) return "<h2>Error: No linked teacher profile</h2>";
  
  const students = window.db.getStudents().filter(s => s.teacherId === currentUser.teacherId);
  const totalStudents = students.length;
  
  // Attendance metrics for today (using ISO date format)
  const todayStr = new Date().toISOString().split("T")[0];
  const attendanceRecords = window.db.getAttendance().filter(a => a.date === todayStr);
  
  let presentToday = 0;
  let absentToday = 0;
  students.forEach(s => {
    const record = attendanceRecords.find(a => a.studentId === s.studentId);
    if (record) {
      if (record.status.toLowerCase() === "present") presentToday++;
      else absentToday++;
    }
  });
  
  // Recent attendance list (past 8 records of attendance for teacher's students)
  const recentAttendances = [...window.db.getAttendance()]
    .filter(a => students.some(s => s.studentId === a.studentId))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);
    
  return `
    <div class="widgets-grid">
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">My Students</span>
          <span class="widget-value">${totalStudents}</span>
        </div>
        <div class="widget-icon widget-icon-blue"><i data-lucide="users"></i></div>
      </div>
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Present Today (${todayStr})</span>
          <span class="widget-value" style="color: var(--success);">${presentToday}</span>
        </div>
        <div class="widget-icon widget-icon-emerald"><i data-lucide="check-circle"></i></div>
      </div>
      <div class="widget-card">
        <div class="widget-info">
          <span class="widget-label">Absent Today (${todayStr})</span>
          <span class="widget-value" style="color: var(--danger);">${absentToday}</span>
        </div>
        <div class="widget-icon widget-icon-rose"><i data-lucide="x-circle"></i></div>
      </div>
    </div>
    
    <div class="section-card">
      <div class="section-header">
        <h3 class="section-title">Recent Student Attendance Log</h3>
        <button class="btn btn-primary" onclick="window.location.hash='#teacher-attendance'">
          <i data-lucide="clipboard-check"></i> Manage Attendance
        </button>
      </div>
      <div class="table-responsive">
        <table class="table-custom">
          <thead>
            <tr>
              <th>Date</th>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Class</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${recentAttendances.map(a => {
              const std = students.find(s => s.studentId === a.studentId);
              if (!std) return "";
              const badge = a.status.toLowerCase() === "present" ? "badge-success" : "badge-danger";
              return `
                <tr>
                  <td><strong>${a.date}</strong></td>
                  <td>${a.studentId}</td>
                  <td>${std.name}</td>
                  <td>${std.class}</td>
                  <td><span class="badge ${badge}">${a.status}</span></td>
                </tr>
              `;
            }).join("")}
            ${recentAttendances.length === 0 ? "<tr><td colspan='5' style='text-align:center; padding:2rem;'>No attendance logs stored yet.</td></tr>" : ""}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 12. ATTENDANCE VIEW (Teacher Only)
function getAttendanceTemplate() {
  if (!currentUser || !currentUser.teacherId) return "<h2>Error: No linked teacher profile</h2>";
  
  const teachers = window.db.getTeachers();
  const linkedTeacher = teachers.find(t => t.teacherId === currentUser.teacherId);
  const schools = window.db.getSchools();
  const mySchool = schools.find(s => s.schoolCode === linkedTeacher?.schoolId);
  
  const todayStr = new Date().toISOString().split("T")[0];
  
  return `
    <div class="attendance-header-selectors">
      <div class="form-group" style="margin-bottom:0; min-width: 250px;">
        <label class="form-label">Active School Location</label>
        <select id="att-school-select" class="form-control" style="pointer-events: none; background-color: var(--bg-app);" readonly>
          ${mySchool ? `<option value="${mySchool.schoolCode}">${mySchool.name}</option>` : `<option value="">No school assigned</option>`}
        </select>
      </div>
      <div class="form-group" style="margin-bottom:0; min-width: 150px;">
        <label class="form-label">Grade</label>
        <select id="att-grade-select" class="form-control">
          <option value="all">All Grades</option>
          <option value="Prep">Prep</option>
          <option value="Grade 1">Grade 1</option>
          <option value="Grade 2">Grade 2</option>
          <option value="Grade 3">Grade 3</option>
          <option value="Grade 4">Grade 4</option>
          <option value="Grade 5">Grade 5</option>
        </select>
      </div>
      <div class="form-group" style="margin-bottom:0; min-width: 200px;">
        <label class="form-label">Attendance Date</label>
        <input type="date" id="att-date-select" class="form-control" value="${todayStr}">
      </div>
      <button class="btn btn-secondary" onclick="markAllPresent()" style="height:42px;"><i data-lucide="check-square"></i> Mark All Present</button>
    </div>
    
    <div class="attendance-table-card">
      <div class="table-responsive">
        <table class="table-custom">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Class</th>
              <th>Roll Status</th>
            </tr>
          </thead>
          <tbody id="attendance-students-list">
            <!-- Render list of students dynamically on select -->
          </tbody>
        </table>
      </div>
      <div style="padding: 1.25rem 1.5rem; display: flex; justify-content: flex-end; border-top: 1px solid var(--border); background-color: #fafbfd;">
        <button class="btn btn-primary" id="save-attendance-btn"><i data-lucide="save"></i> Save Attendance</button>
      </div>
    </div>
  `;
}

function renderAttendanceStudents() {
  const tbody = document.getElementById("attendance-students-list");
  if (!tbody) return;
  
  const schCode = document.getElementById("att-school-select").value;
  const school = window.db.getSchools().find(s => s.schoolCode === schCode);
  const dateStr = document.getElementById("att-date-select").value;
  
  if (!school) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align: center; padding:2rem;">No school selected.</td></tr>`;
    return;
  }
  
  // Security guard: the teacher can only view/mark attendance for her own school
  const activeTeacher = window.db.getTeachers().find(t => t.teacherId === currentUser.teacherId);
  if (activeTeacher && activeTeacher.schoolId !== schCode) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--danger); padding:2rem;">Access Denied: You can only view/mark attendance for your own school.</td></tr>`;
    return;
  }
  
  // Filter students that study in this school
  let students = window.db.getStudents().filter(s => s.schoolName === school.name);
  
  const gradeSelect = document.getElementById("att-grade-select");
  const gradeFilter = gradeSelect ? gradeSelect.value : "all";
  
  if (gradeFilter !== "all") {
    students = students.filter(s => s.class === gradeFilter);
  } else {
    // Sort and group by grade in specific order: Prep, Grade 1, Grade 2, Grade 3, Grade 4, Grade 5
    const gradeOrder = {
      "Prep": 0,
      "Grade 1": 1,
      "Grade 2": 2,
      "Grade 3": 3,
      "Grade 4": 4,
      "Grade 5": 5
    };
    students.sort((a, b) => {
      const orderA = gradeOrder[a.class] !== undefined ? gradeOrder[a.class] : 99;
      const orderB = gradeOrder[b.class] !== undefined ? gradeOrder[b.class] : 99;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return a.name.localeCompare(b.name);
    });
  }
  
  const existingAttendance = window.db.getAttendance().filter(a => a.date === dateStr);
  
  let html = "";
  students.forEach(std => {
    const record = existingAttendance.find(a => a.studentId === std.studentId);
    const status = record ? record.status : "Present"; // Default to Present
    
    html += `
      <tr class="attendance-row" data-student-id="${std.studentId}">
        <td><strong>${std.name}</strong></td>
        <td>${std.class}</td>
        <td>
          <div class="attendance-toggle-group">
            <button type="button" class="attendance-toggle-btn present ${status === "Present" ? "active" : ""}" onclick="toggleAttendanceRow('${std.studentId}', 'Present')">Present</button>
            <button type="button" class="attendance-toggle-btn absent ${status === "Absent" ? "active" : ""}" onclick="toggleAttendanceRow('${std.studentId}', 'Absent')">Absent</button>
          </div>
        </td>
      </tr>
    `;
  });
  
  if (students.length === 0) {
    html = `<tr><td colspan="3" style="text-align: center; padding: 2rem;">No students found matching your criteria.</td></tr>`;
  }
  
  tbody.innerHTML = html;
  initFloatingScrollbars();
}

function toggleAttendanceRow(studentId, status) {
  const row = document.querySelector(`.attendance-row[data-student-id="${studentId}"]`);
  if (!row) return;
  
  const pBtn = row.querySelector(".present");
  const aBtn = row.querySelector(".absent");
  
  if (status === "Present") {
    pBtn.classList.add("active");
    aBtn.classList.remove("active");
  } else {
    pBtn.classList.remove("active");
    aBtn.classList.add("active");
  }
}

window.toggleAttendanceRow = toggleAttendanceRow;

function markAllPresent() {
  const rows = document.querySelectorAll(".attendance-row");
  rows.forEach(row => {
    const studentId = row.getAttribute("data-student-id");
    toggleAttendanceRow(studentId, "Present");
  });
  showAlert("Marked all students as present.");
}

window.markAllPresent = markAllPresent;

function bindAttendanceEvents() {
  const schSelect = document.getElementById("att-school-select");
  const dateSelect = document.getElementById("att-date-select");
  const gradeSelect = document.getElementById("att-grade-select");
  
  if (schSelect) schSelect.addEventListener("change", renderAttendanceStudents);
  if (dateSelect) dateSelect.addEventListener("change", renderAttendanceStudents);
  if (gradeSelect) gradeSelect.addEventListener("change", renderAttendanceStudents);
  
  renderAttendanceStudents();
  
  const saveBtn = document.getElementById("save-attendance-btn");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const dateStr = document.getElementById("att-date-select").value;
      if (!dateStr) {
        alert("Please select a date!");
        return;
      }
      
      const rows = document.querySelectorAll(".attendance-row");
      const localAttendance = window.db.getAttendance();
      
      // Filter out existing records for these students on this date
      const studentsToUpdate = [];
      rows.forEach(row => {
        const studentId = row.getAttribute("data-student-id");
        const status = row.querySelector(".present").classList.contains("active") ? "Present" : "Absent";
        studentsToUpdate.push({ studentId, status });
      });
      
      if (studentsToUpdate.length === 0) {
        alert("No student attendance to record!");
        return;
      }
      
      // Clean up previous records in local db array for these students on this date
      let updatedAttendance = localAttendance.filter(a => 
        !(a.date === dateStr && studentsToUpdate.some(s => s.studentId === a.studentId))
      );
      
      // Push new logs
      studentsToUpdate.forEach(item => {
        updatedAttendance.push({
          studentId: item.studentId,
          date: dateStr,
          status: item.status
        });
      });
      
      window.db.saveAttendance(updatedAttendance);
      showAlert(`Attendance for ${dateStr} saved successfully!`);
    });
  }
}

// Global scope helpers for onclick attributes in HTML
window.viewStudentDetails = viewStudentDetails;
window.editStudentDetails = editStudentDetails;
window.deleteStudentConfirm = deleteStudentConfirm;
window.closeDetailsModal = closeDetailsModal;
window.closeEditModal = closeEditModal;
window.closeDeleteModal = closeDeleteModal;

window.viewTeacherDetails = viewTeacherDetails;
window.editTeacherDetails = editTeacherDetails;
window.deleteTeacherConfirm = deleteTeacherConfirm;

window.viewSchoolDetails = viewSchoolDetails;
window.editSchoolDetails = editSchoolDetails;
window.deleteSchoolConfirm = deleteSchoolConfirm;
window.executeDeleteSchool = executeDeleteSchool;

window.executeDeleteStudent = executeDeleteStudent;
window.executeDeleteTeacher = executeDeleteTeacher;
window.addTeacherDialog = addTeacherDialog;
window.addSchoolDialog = addSchoolDialog;
window.closeProfileModal = closeProfileModal;

// --- End-of-Year Student Promotion Views and Logic ---
let promotionStates = { search: "", filter: "all" };

function getPromotionPageTemplate() {
  return `
    <div class="section-card">
      <div class="section-header">
        <h3 class="section-title">End-of-Year Student Promotion</h3>
        <span class="badge badge-info">School Year Processing</span>
      </div>
      
      <div class="actions-bar">
        <div class="search-input-wrapper">
          <i data-lucide="search"></i>
          <input type="text" id="promotion-search" class="search-input" placeholder="Search by student name or ID...">
        </div>
        <select id="promotion-filter-class" class="filter-select">
          <option value="all">All Grades</option>
          <option value="Prep">Prep</option>
          <option value="Grade 1">Grade 1</option>
          <option value="Grade 2">Grade 2</option>
          <option value="Grade 3">Grade 3</option>
          <option value="Grade 4">Grade 4</option>
          <option value="Grade 5">Grade 5</option>
        </select>
      </div>
      
      <div class="table-responsive">
        <table class="table-custom">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Current Grade</th>
              <th>Status/Result</th>
              <th>Promotion Action / Set Result</th>
              <th>Pass-out Date (Grade 5 Only)</th>
            </tr>
          </thead>
          <tbody id="promotion-table-body">
            <!-- Render list dynamically -->
          </tbody>
        </table>
      </div>
      
      <div style="padding: 1.5rem; display: flex; justify-content: flex-end; border-top: 1px solid var(--border); background-color: #fafbfd; gap: 1rem; align-items: center; flex-wrap: wrap;">
        <span style="font-size: 0.85rem; color: var(--text-secondary);">
          <i data-lucide="info" style="width:16px; height:16px; display:inline-block; vertical-align:middle; margin-right:4px;"></i>
          Passing students will advance one grade. Grade 5 graduates require a pass-out date.
        </span>
        <button class="btn btn-primary" id="process-promotion-btn">
          <i data-lucide="trending-up"></i> Process & Save Promotions
        </button>
      </div>
    </div>
  `;
}

function renderPromotionTable() {
  const body = document.getElementById("promotion-table-body");
  if (!body) return;
  
  let students = window.db.getStudents();
  const teachers = window.db.getTeachers();
  const schools = window.db.getSchools();
  
  // Restrict to teacher's own school
  const activeTeacher = teachers.find(t => t.teacherId === currentUser.teacherId);
  if (!activeTeacher) {
    body.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem;">Teacher record not found.</td></tr>`;
    return;
  }
  const teacherSchool = schools.find(s => s.schoolCode === activeTeacher.schoolId);
  if (!teacherSchool) {
    body.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem;">School assignment not found.</td></tr>`;
    return;
  }
  
  // Filter by school name and exclude Graduated students
  students = students.filter(s => s.schoolName === teacherSchool.name && s.class !== "Graduated");
  
  // Apply Search
  if (promotionStates.search) {
    const q = promotionStates.search.toLowerCase();
    students = students.filter(s => s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q));
  }
  
  // Apply Grade Filter
  if (promotionStates.filter !== "all") {
    students = students.filter(s => s.class === promotionStates.filter);
  }
  
  let html = "";
  students.forEach(student => {
    const isGrade5 = student.class === "Grade 5";
    
    html += `
      <tr class="promotion-row" data-student-id="${student.studentId}" data-current-class="${student.class}">
        <td><strong>${student.studentId}</strong></td>
        <td>${student.name}</td>
        <td><span class="badge badge-info">${student.class}</span></td>
        <td>
          <span class="badge ${student.result === 'Pass' ? 'badge-success' : (student.result === 'Fail' ? 'badge-danger' : 'badge-warning')}">
            ${student.result || "Not Processed"}
          </span>
        </td>
        <td>
          <select class="form-control promotion-result-select" style="width: 150px;" onchange="handlePromotionResultChange('${student.studentId}')">
            <option value="Pass" ${student.result === 'Pass' ? 'selected' : ''}>Pass (Promote)</option>
            <option value="Fail" ${student.result === 'Fail' ? 'selected' : ''}>Fail (Retain)</option>
            <option value="Dropout" ${student.result === 'Dropout' ? 'selected' : ''}>Dropout</option>
          </select>
        </td>
        <td>
          <input type="date" class="form-control promotion-passout-date" 
                 id="passout-date-${student.studentId}" 
                 style="width: 160px; display: ${isGrade5 ? 'block' : 'none'};" 
                 value="${student.passOutDate || ''}"
                 ${isGrade5 ? 'required' : 'disabled'}>
        </td>
      </tr>
    `;
  });
  
  if (students.length === 0) {
    html = `<tr><td colspan="6" style="text-align: center; padding: 2rem;">No active students found.</td></tr>`;
  }
  
  body.innerHTML = html;
  if (window.lucide) window.lucide.createIcons();
  initFloatingScrollbars();
}

function handlePromotionResultChange(studentId) {
  const row = document.querySelector(`.promotion-row[data-student-id="${studentId}"]`);
  if (!row) return;
  
  const currentClass = row.getAttribute("data-current-class");
  if (currentClass !== "Grade 5") return; // Only Grade 5 has pass-out date
  
  const resultSelect = row.querySelector(".promotion-result-select");
  const dateInput = document.getElementById(`passout-date-${studentId}`);
  if (!resultSelect || !dateInput) return;
  
  if (resultSelect.value === "Pass") {
    dateInput.style.display = "block";
    dateInput.removeAttribute("disabled");
    dateInput.setAttribute("required", "true");
  } else {
    dateInput.style.display = "none";
    dateInput.setAttribute("disabled", "true");
    dateInput.removeAttribute("required");
  }
}

function bindPromotionEvents() {
  const searchInput = document.getElementById("promotion-search");
  const classFilter = document.getElementById("promotion-filter-class");
  const processBtn = document.getElementById("process-promotion-btn");
  
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      promotionStates.search = e.target.value;
      renderPromotionTable();
    });
  }
  
  if (classFilter) {
    classFilter.addEventListener("change", (e) => {
      promotionStates.filter = e.target.value;
      renderPromotionTable();
    });
  }
  
  if (processBtn) {
    processBtn.addEventListener("click", () => {
      const rows = document.querySelectorAll(".promotion-row");
      if (rows.length === 0) {
        alert("No students to promote.");
        return;
      }
      
      // Validate first
      let isValid = true;
      const promotionsToProcess = [];
      
      rows.forEach(row => {
        const studentId = row.getAttribute("data-student-id");
        const currentClass = row.getAttribute("data-current-class");
        const resultSelect = row.querySelector(".promotion-result-select");
        const dateInput = document.getElementById(`passout-date-${studentId}`);
        
        if (resultSelect) {
          const result = resultSelect.value;
          let passOutDate = "";
          
          if (currentClass === "Grade 5" && result === "Pass") {
            if (!dateInput || !dateInput.value) {
              isValid = false;
              if (dateInput) dateInput.style.borderColor = "var(--danger)";
            } else {
              if (dateInput) dateInput.style.borderColor = "var(--border)";
              passOutDate = dateInput.value;
            }
          }
          
          promotionsToProcess.push({ studentId, currentClass, result, passOutDate });
        }
      });
      
      if (!isValid) {
        alert("Please enter a Pass-out Date for all passing Grade 5 students.");
        return;
      }
      
      if (!confirm("Are you sure you want to process student promotions? This will modify grades and results for selected students.")) {
        return;
      }
      
      // Process database updates
      const students = window.db.getStudents();
      const GRADE_PROGRESSION = {
        "Prep": "Grade 1",
        "Grade 1": "Grade 2",
        "Grade 2": "Grade 3",
        "Grade 3": "Grade 4",
        "Grade 4": "Grade 5",
        "Grade 5": "Graduated"
      };
      
      promotionsToProcess.forEach(item => {
        const studentIdx = students.findIndex(s => s.studentId === item.studentId);
        if (studentIdx !== -1) {
          const student = students[studentIdx];
          student.result = item.result;
          
          if (item.result === "Pass") {
            const nextClass = GRADE_PROGRESSION[item.currentClass];
            if (nextClass) {
              student.class = nextClass;
              if (nextClass === "Graduated") {
                student.passOutDate = item.passOutDate;
              }
            }
          } else if (item.result === "Fail") {
            // Keep current grade
          } else if (item.result === "Dropout") {
            // Keep current grade, mark as dropout
          }
        }
      });
      
      window.db.saveStudents(students);
      showAlert("Student promotions processed successfully!");
      renderPromotionTable();
    });
  }
  
  renderPromotionTable();
}

window.handlePromotionResultChange = handlePromotionResultChange;

// Global array to hold update functions for active floating scrollbars
window.activeFloatingScrollbars = [];

// Global window listeners (bound once)
if (!window.hasFloatingScrollbarListeners) {
  window.addEventListener("scroll", () => {
    window.activeFloatingScrollbars.forEach(update => update());
  });
  window.addEventListener("resize", () => {
    window.activeFloatingScrollbars.forEach(update => update());
  });
  window.hasFloatingScrollbarListeners = true;
}

function initFloatingScrollbars() {
  // Clear previous scrollbars
  document.querySelectorAll(".floating-scrollbar-wrapper").forEach(el => el.remove());
  window.activeFloatingScrollbars = [];
  
  const containers = document.querySelectorAll(".table-responsive");
  containers.forEach(container => {
    const table = container.querySelector("table");
    if (!table) return;
    
    const wrapper = document.createElement("div");
    wrapper.className = "floating-scrollbar-wrapper";
    wrapper.style.position = "fixed";
    wrapper.style.bottom = "0";
    wrapper.style.height = "12px";
    wrapper.style.overflowX = "auto";
    wrapper.style.overflowY = "hidden";
    wrapper.style.zIndex = "99";
    wrapper.style.display = "none";
    wrapper.style.backgroundColor = "transparent";
    
    const content = document.createElement("div");
    content.style.height = "1px";
    wrapper.appendChild(content);
    
    container.parentNode.insertBefore(wrapper, container.nextSibling);
    
    let isSyncingWrapper = false;
    let isSyncingContainer = false;
    
    wrapper.addEventListener("scroll", () => {
      if (!isSyncingWrapper) {
        isSyncingContainer = true;
        container.scrollLeft = wrapper.scrollLeft;
      }
      isSyncingWrapper = false;
    });
    
    container.addEventListener("scroll", () => {
      if (!isSyncingContainer) {
        isSyncingWrapper = true;
        wrapper.scrollLeft = container.scrollLeft;
      }
      isSyncingContainer = false;
    });
    
    function update() {
      const rect = container.getBoundingClientRect();
      const tableWidth = table.scrollWidth;
      const containerWidth = container.clientWidth;
      
      if (tableWidth <= containerWidth) {
        wrapper.style.display = "none";
        return;
      }
      
      content.style.width = tableWidth + "px";
      wrapper.style.width = containerWidth + "px";
      wrapper.style.left = rect.left + "px";
      
      const viewportHeight = window.innerHeight;
      const isBottomBelowFold = rect.bottom > viewportHeight;
      const isTopVisible = rect.top < viewportHeight;
      
      if (isBottomBelowFold && isTopVisible) {
        wrapper.style.display = "block";
      } else {
        wrapper.style.display = "none";
      }
    }
    
    update();
    window.activeFloatingScrollbars.push(update);
    
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        update();
      });
      ro.observe(container);
      ro.observe(table);
    }
  });
}

// Run router on load
document.addEventListener("DOMContentLoaded", () => {
  initRouter();
});
