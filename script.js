const API_URL = "api/shipments.php";

const fields = [
  { key: "shipment_id", label: "Shipment ID", type: "text", required: true, placeholder: "LOAD00000005" },
  { key: "customer_id", label: "Customer ID", type: "text", required: true, placeholder: "CUST00183" },
  { key: "customer_name", label: "Customer Name", type: "text", required: true, placeholder: "Customer name" },
  { key: "account_status", label: "Account Status", type: "select", options: ["Active", "Pending", "Inactive"] },
  { key: "truck_id", label: "Truck ID", type: "text", required: true, placeholder: "TRK00035" },
  { key: "unit_number", label: "Unit Number", type: "text", placeholder: "0000" },
  { key: "model_year", label: "Model Year", type: "text", min: 1900, max: 2100 },
  { key: "fuel_type", label: "Fuel Type", type: "select", options: ["Diesel", "Gasoline", "CNG", "LNG", "Electric", "Hybrid", "Other"] },
  { key: "truck_status", label: "Truck Status", type: "select", options: ["Active", "Maintenance", "Inactive"] },
  { key: "driver_id", label: "Driver ID", type: "text", placeholder: "DRV00117" },
  { key: "driver_name", label: "Driver Name", type: "text", placeholder: "Driver name" },
  { key: "employment_status", label: "Employment Status", type: "select", options: ["Active", "Inactive"] },
  { key: "route_id", label: "Route ID", type: "text", placeholder: "RTE00019" },
  { key: "origin_city", label: "Origin City", type: "text", required: true, placeholder: "Miami" },
  { key: "destination_city", label: "Destination City", type: "text", required: true, placeholder: "Seattle" },
  { key: "typical_distance_km", label: "Typical Distance (km)", type: "text", min: 0, step: "any" },
  { key: "shipment_date", label: "Shipment Date", type: "text", required: true, placeholder: "Use the date format from your CSV" },
  { key: "shipment_type", label: "Shipment Type", type: "select", options: ["Dry Van", "Refrigerated"] },
  { key: "cargo_weight_kg", label: "Cargo Weight (kg)", type: "text", min: 0, step: "any" },
  { key: "actual_distance_km", label: "Actual Distance (km)", type: "text", min: 0, step: "any" },
  { key: "actual_duration_hours", label: "Actual Duration (hours)", type: "text", min: 0, step: "any" },
  { key: "shipment_revenue", label: "Shipment Revenue (Rp)", type: "text", min: 0, step: "any" }
];

const $ = (id) => document.getElementById(id);
let shipments = [];
let editingId = null;
let deletingId = null;
let toastTimer = null;

async function loadShipments() {
  try {
    const response = await fetch(API_URL);
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "Unable to load shipments.");
    shipments = result.data;
    render();
  } catch (error) {
    showToast("Could not connect to database. Check XAMPP and database.php.", true);
    console.error(error);
  }
}

async function apiRequest(method, payload = null, id = null) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (payload !== null) options.body = JSON.stringify(payload);
  const url = id === "all" ? `${API_URL}?all=1` : (id !== null ? `${API_URL}?id=${encodeURIComponent(id)}` : API_URL);
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message || "Database request failed.");
  return result;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function numberValue(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function formatNumber(value) {
  if (value === "" || value == null) return "—";

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return number.toLocaleString("id-ID", {
    maximumFractionDigits: 20
  });
}

function formatMoney(value) {
  return "Rp " + formatNumber(value);
}

function statusClass(value) {
  const normalized = String(value || "").toLowerCase().replace(/\s+/g, "-");
  if (["active", "employed"].includes(normalized)) return "status-active";
  if (["pending", "maintenance"].includes(normalized)) return "status-pending";
  return "status-inactive";
}

function renderDashboard() {
  $("totalShipments").textContent = formatNumber(shipments.length);
  $("totalDistance").innerHTML = `${formatNumber(shipments.reduce((sum, row) => sum + numberValue(row.actual_distance_km), 0))} <small>km</small>`;
  $("totalRevenue").textContent = formatMoney(shipments.reduce((sum, row) => sum + numberValue(row.shipment_revenue), 0));
  const durations = shipments.filter(row => row.actual_duration_hours !== "" && row.actual_duration_hours != null);
  const avg = durations.length ? durations.reduce((sum, row) => sum + numberValue(row.actual_duration_hours), 0) / durations.length : 0;
  $("avgDuration").innerHTML = `${formatNumber(avg, 1)} <small>hrs</small>`;
}

function getFilteredShipments() {
  const query = $("searchInput").value.trim().toLowerCase();
  const truckStatus = $("truckStatusFilter").value;
  const shipmentType = $("shipmentTypeFilter").value;
  return shipments.filter(row => {
    const haystack = fields.map(field => row[field.key] ?? "").join(" ").toLowerCase();
    return (!query || haystack.includes(query)) &&
      (!truckStatus || row.truck_status === truckStatus) &&
      (!shipmentType || row.shipment_type === shipmentType);
  });
}

function renderTable() {
  const filtered = getFilteredShipments();
  $("resultCount").textContent = `Showing ${filtered.length} of ${shipments.length} shipment${shipments.length === 1 ? "" : "s"}`;
  $("shipmentTableBody").innerHTML = filtered.map(row => {
    const cells = fields.map(field => {
      const value = row[field.key] ?? "";
      if (["account_status", "truck_status", "employment_status"].includes(field.key)) {
        return `<td><span class="status ${statusClass(value)}">${escapeHtml(value || "—")}</span></td>`;
      }
      if (field.key === "shipment_id") return `<td><span class="shipment-id">${escapeHtml(value)}</span></td>`;
      if (field.key === "customer_name") return `<td class="customer-name">${escapeHtml(value || "—")}</td>`;
      if (field.key === "shipment_revenue") return `<td>${escapeHtml(value === "" ? "—" : value)}</td>`;
if (
  ["typical_distance_km", "cargo_weight_kg", "actual_distance_km"]
    .includes(field.key)
) {
  return `<td>${
    value === "" ? "—" : formatNumber(value)
  }</td>`;
}

if (field.key === "model_year") {
  return `<td>${escapeHtml(value === "" ? "—" : value)}</td>`;
}      if (field.key === "actual_duration_hours") return `<td>${escapeHtml(value === "" ? "—" : value)}</td>`;
      return `<td>${escapeHtml(value === "" ? "—" : value)}</td>`;
    }).join("");
    return `<tr>${cells}<td><div class="row-actions">
      <button class="action-button" data-action="edit" data-id="${escapeHtml(row.shipment_id)}" aria-label="Edit shipment ${escapeHtml(row.shipment_id)}">✎ Edit</button>
      <button class="action-button delete" data-action="delete" data-id="${escapeHtml(row.shipment_id)}" aria-label="Delete ${escapeHtml(row.shipment_id)}">⌫ Delete</button>
    </div></td></tr>`;
  }).join("");
  $("emptyState").classList.toggle("hidden", filtered.length > 0);
  $("shipmentTableBody").closest("table").classList.toggle("hidden", filtered.length === 0);
}

function render() {
  renderDashboard();
  renderTable();
  renderDashboardPanels();
  if (currentPage !== "dashboard" && currentPage !== "shipments") renderGenericPage(currentPage);
}

let currentPage = "dashboard";
const pageInfo = {
  dashboard: { title: "Dashboard", eyebrow: "OPERATIONS OVERVIEW", description: "A real-time overview of your shipment operations and fleet activity." },
  shipments: { title: "Shipment Management", eyebrow: "OPERATIONS MANAGEMENT", description: "Monitor shipments, track fleet performance, and manage deliveries." },
  fleet: { title: "Fleet Management", eyebrow: "WORKSPACE", description: "Review your trucks and their current operational status." },
  drivers: { title: "Driver Management", eyebrow: "WORKSPACE", description: "Review drivers associated with shipment records." },
  routes: { title: "Route Management", eyebrow: "WORKSPACE", description: "Explore origin and destination pairs recorded in shipments." },
  customers: { title: "Customer Management", eyebrow: "WORKSPACE", description: "Review customers and their account status." },
  "fuel-efficiency": { title: "Fuel Efficiency", eyebrow: "ANALYTICS", description: "Explore distance and fleet activity metrics available in your current dataset." },
  reports: { title: "Reports", eyebrow: "ANALYTICS", description: "Review and export a summary of your shipment data." }
};

function navigateTo(page) {
  if (!pageInfo[page]) page = "dashboard";
  currentPage = page;
  document.querySelectorAll(".page-view").forEach(view => view.classList.add("hidden"));
  if (page === "dashboard" || page === "shipments") $(`view-${page}`).classList.remove("hidden");
  else {
    $("view-generic").classList.remove("hidden");
    renderGenericPage(page);
  }
  document.querySelectorAll(".nav-link[data-page]").forEach(link => {
    const active = link.dataset.page === page;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
  });
  $("breadcrumbCurrent").textContent = pageInfo[page].title;
  document.title = `FleetFuel | ${pageInfo[page].title}`;
  if (location.hash !== `#${page}`) history.replaceState(null, "", `#${page}`);
  if (page === "dashboard") renderDashboardPanels();
  if (page === "reports") renderGenericPage("reports");
}

function uniqueRows(key) {
  const map = new Map();
  shipments.forEach(row => {
    const value = String(row[key] ?? "").trim();
    if (!value) return;
    if (!map.has(value)) map.set(value, row);
  });
  return [...map.entries()].map(([value, row]) => ({ value, row }));
}

function renderDashboardPanels() {
  const chart = $("activityChart");
  const statusSummary = $("fleetStatusSummary");
  if (!chart || !statusSummary) return;
  const groups = {};
  shipments.forEach(row => {
    const date = row.shipment_date || "Undated";
    groups[date] = (groups[date] || 0) + 1;
  });
  const latest = Object.entries(groups).sort((a,b) => a[0].localeCompare(b[0])).slice(-7);
  const max = Math.max(1, ...latest.map(item => item[1]));
  chart.innerHTML = latest.length ? latest.map(([date,count]) => {
    const label = date === "Undated" ? date : date.slice(5);
    return `<div class="chart-column"><span class="chart-count">${count}</span><div class="chart-bar" style="height:${Math.max(5, count/max*112)}px"></div><span class="chart-label">${escapeHtml(label)}</span></div>`;
  }).join("") : '<p class="subtitle">Add shipments to see activity here.</p>';
  const trucks = uniqueRows("truck_id");
  const counts = { Active: 0, Maintenance: 0, Inactive: 0, Other: 0 };
  trucks.forEach(({row}) => { const status = row.truck_status || "Other"; counts[counts[status] !== undefined ? status : "Other"]++; });
  const total = Math.max(1, trucks.length);
  statusSummary.innerHTML = Object.entries(counts).filter(([label,count]) => count > 0 || label !== "Other").map(([label,count]) =>
    `<div class="status-line"><span>${label}</span><div class="status-track"><div class="status-fill" style="width:${count/total*100}%"></div></div><strong>${count}</strong></div>`
  ).join("");
}

function genericTable(headers, rows) {
  if (!rows.length) return '<div class="empty-state"><div class="empty-icon">▤</div><h3>No data available</h3><p>Add shipment records to populate this page.</p></div>';
  return `<div class="generic-table-wrap"><table class="generic-table"><thead><tr>${headers.map(h=>`<th>${escapeHtml(h.label)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${headers.map(h=>`<td>${h.render ? h.render(row) : escapeHtml(row[h.key] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function renderGenericPage(page) {
  const info = pageInfo[page];
  if (!info) return;
  const root = $("view-generic");
  let body = "";
  if (page === "fleet") {
    const rows = uniqueRows("truck_id").map(({value, row}) => ({...row, truck_id:value}));
    body = genericTable([{key:"truck_id",label:"Truck ID"},{key:"unit_number",label:"Unit Number"},{key:"model_year",label:"Model Year"},{key:"fuel_type",label:"Fuel Type"},{key:"truck_status",label:"Truck Status",render:r=>`<span class="status ${statusClass(r.truck_status)}">${escapeHtml(r.truck_status || "Unknown")}</span>`},{key:"shipments",label:"Shipments",render:r=>shipments.filter(s=>s.truck_id===r.truck_id).length}], rows);
  } else if (page === "drivers") {
    const rows = uniqueRows("driver_id").map(({value,row})=>({...row,driver_id:value}));
    body = genericTable([{key:"driver_id",label:"Driver ID"},{key:"driver_name",label:"Driver Name"},{key:"employment_status",label:"Employment Status",render:r=>`<span class="status ${statusClass(r.employment_status)}">${escapeHtml(r.employment_status || "Unknown")}</span>`},{key:"truck_id",label:"Truck ID"},{key:"shipment_count",label:"Shipments",render:r=>shipments.filter(s=>s.driver_id===r.driver_id).length}],rows);
  } else if (page === "routes") {
    const map = new Map();
    shipments.forEach(r=>{ const id=r.route_id || `${r.origin_city || "—"} → ${r.destination_city || "—"}`; if(!map.has(id)) map.set(id,{...r,route_id:id}); });

body = genericTable([
  {key:"route_id",label:"Route ID"},
  {key:"origin_city",label:"Origin City"},
  {key:"destination_city",label:"Destination City"},
  {
    key:"typical_distance_km",
    label:"Typical Distance (km)",
    render:r => formatNumber(r.typical_distance_km)
  },
  {
    key:"actual_distance_km",
    label:"Latest Actual Distance (km)",
    render:r => formatNumber(r.actual_distance_km)
  }
], [...map.values()]);
  } else if (page === "customers") {
    const rows = uniqueRows("customer_id").map(({value,row})=>({...row,customer_id:value}));
    body = genericTable([{key:"customer_id",label:"Customer ID"},{key:"customer_name",label:"Customer Name"},{key:"account_status",label:"Account Status",render:r=>`<span class="status ${statusClass(r.account_status)}">${escapeHtml(r.account_status || "Unknown")}</span>`},{key:"shipment_count",label:"Shipments",render:r=>shipments.filter(s=>s.customer_id===r.customer_id).length},{key:"revenue",label:"Total Revenue",render:r=>formatMoney(shipments.filter(s=>s.customer_id===r.customer_id).reduce((sum,s)=>sum+numberValue(s.shipment_revenue),0))}],rows);
  } else if (page === "fuel-efficiency") {
    const trucks = uniqueRows("truck_id").map(({value,row})=>({ ...row, truck_id:value, distance:shipments.filter(s=>s.truck_id===value).reduce((sum,s)=>sum+numberValue(s.actual_distance_km),0), trips:shipments.filter(s=>s.truck_id===value).length }));
    body = `<div class="notice-panel">Your current final table does not include fuel consumed (such as liters or gallons). True fuel efficiency like km/L or L/100 km cannot be calculated yet. For now, this page shows distance and shipment activity by truck.</div><div style="height:16px"></div>` + genericTable([{key:"truck_id",label:"Truck ID"},{key:"unit_number",label:"Unit Number"},{key:"fuel_type",label:"Fuel Type"},{key:"trips",label:"Shipments",render:r=>r.trips},{key:"distance",label:"Total Actual Distance (km)",render:r=>formatNumber(r.distance)}],trucks);
  } else if (page === "reports") {
    body = `<div class="generic-kpis"><div class="generic-kpi"><span>Total Shipments</span><strong>${formatNumber(shipments.length)}</strong></div><div class="generic-kpi"><span>Total Actual Distance</span><strong>${formatNumber(shipments.reduce((sum,r)=>sum+numberValue(r.actual_distance_km),0))} km</strong></div><div class="generic-kpi"><span>Total Revenue</span><strong>${formatMoney(shipments.reduce((sum,r)=>sum+numberValue(r.shipment_revenue),0))}</strong></div></div><button class="button button-primary" id="reportExportBtn">↓ Export shipment report (CSV)</button>`;
  }
  root.innerHTML = `<section class="page-heading"><div><p class="eyebrow">${escapeHtml(info.eyebrow)}</p><h1>${escapeHtml(info.title)}</h1><p class="subtitle">${escapeHtml(info.description)}</p></div>${page === "fleet" || page === "drivers" || page === "routes" || page === "customers" ? '<button class="button button-secondary" id="relatedShipmentBtn">Manage in Shipments ↗</button>' : ''}</section><div class="generic-page-card"><div class="generic-page-intro"><h2>${page === "reports" ? "Shipment Summary" : page === "fuel-efficiency" ? "Truck Activity" : info.title}</h2><p>${page === "reports" ? "Summary values are calculated from the saved shipment records." : "This view is populated automatically from the shipment records you have saved."}</p></div>${body}</div>`;
  const exportButton = $("reportExportBtn");
  if (exportButton) exportButton.addEventListener("click", exportCSV);
  const manageButton = $("relatedShipmentBtn");
  if (manageButton) manageButton.addEventListener("click", () => navigateTo("shipments"));
}

let lookups = { customers: [], drivers: [], routes: [] };
let trucksForOrigin = [];

async function loadLookups() {
  const response = await fetch(`${API_URL}?lookups=1`);
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message || 'Could not load master data.');
  lookups = result;
}

function optionList(items, valueKey, labelFn, selected = '') {
  return '<option value="">Select...</option>' + items.map(item =>
    `<option value="${escapeHtml(item[valueKey])}" ${String(item[valueKey])===String(selected)?'selected':''}>${escapeHtml(labelFn(item))}</option>`
  ).join('');
}

function buildForm() {
  const formFields = [
    ['customer_id','Customer','select'], ['customer_name','Customer Name','readonly'],
    ['account_status','Account Status','readonly'], ['origin_city','Origin City','select'],
    ['destination_city','Destination City','select'], ['route_id','Route ID','readonly'],
    ['truck_id','Truck ID','select'], ['unit_number','Unit Number','readonly'],
    ['model_year','Model Year','readonly'], ['fuel_type','Fuel Type','readonly'],
    ['truck_status','Truck Status','readonly'], ['driver_id','Driver','select'],
    ['driver_name','Driver Name','readonly'], ['employment_status','Employment Status','readonly'],
    ['shipment_date','Shipment Date','date'], ['shipment_type','Shipment Type','shipment-type'],
    ['cargo_weight_kg','Cargo Weight (kg)','number'], ['actual_distance_km','Actual Distance (km)','number'],
    ['actual_duration_hours','Actual Duration (hours)','number'], ['shipment_revenue','Shipment Revenue','number']
  ];
  $('formFields').innerHTML = formFields.map(([key,label,type]) => {
    const id=`field-${key}`; let control='';
    if(type==='readonly') control=`<input id="${id}" name="${key}" type="text" readonly class="auto-field">`;
    else if(type==='select') control=`<select id="${id}" name="${key}" required><option value="">Select ${label}</option></select>`;
    else if(type==='date') control=`<input id="${id}" name="${key}" type="date" required>`;
    else if(type==='shipment-type') control=`<select id="${id}" name="${key}"><option value="">Select shipment type</option><option>Dry Van</option><option>Refrigerated</option></select>`;
    else control=`<input id="${id}" name="${key}" type="number" min="0" step="any">`;
    return `<div class="form-field"><label for="${id}">${label}${['customer_id','origin_city','destination_city','truck_id','driver_id','shipment_date'].includes(key)?' *':''}</label>${control}</div>`;
  }).join('');
  const customer=$('field-customer_id');
  customer.innerHTML=optionList(lookups.customers,'customer_id',x=>`${x.customer_id} — ${x.customer_name}`);
  $('field-driver_id').innerHTML=optionList(lookups.drivers,'driver_id',x=>`${x.driver_id} — ${x.driver_name}`);
  $('field-origin_city').innerHTML=optionList([...new Map(lookups.routes.map(r=>[r.origin_city,{origin_city:r.origin_city}])).values()],'origin_city',x=>x.origin_city);
  $('field-customer_id').addEventListener('change',()=>{
    const c=lookups.customers.find(x=>x.customer_id===$('field-customer_id').value);
    $('field-customer_name').value=c?.customer_name||''; $('field-account_status').value=c?.account_status||'';
  });
  $('field-driver_id').addEventListener('change',()=>{
    const d=lookups.drivers.find(x=>x.driver_id===$('field-driver_id').value);
    $('field-driver_name').value=d?.driver_name||''; $('field-employment_status').value=d?.employment_status||'';
  });
  $('field-origin_city').addEventListener('change', updateDestinationsAndTrucks);
  $('field-destination_city').addEventListener('change', updateRoute);
  $('field-truck_id').addEventListener('change', updateTruckDetails);
}

async function updateDestinationsAndTrucks() {
  const origin=$('field-origin_city').value;
  const destinations=lookups.routes.filter(r=>r.origin_city===origin);
  $('field-destination_city').innerHTML=optionList([...new Map(destinations.map(r=>[r.destination_city,{destination_city:r.destination_city}])).values()],'destination_city',x=>x.destination_city);
  $('field-route_id').value='';
  $('field-truck_id').innerHTML='<option value="">Loading trucks...</option>';
  ['unit_number','model_year','fuel_type','truck_status'].forEach(k=>$(`field-${k}`).value='');
  if(!origin) { $('field-truck_id').innerHTML='<option value="">Select origin city first</option>'; return; }
  try {
    const res=await fetch(`${API_URL}?trucks_for_origin=${encodeURIComponent(origin)}`); const data=await res.json();
    if(!data.success) throw new Error(data.message);
    trucksForOrigin=data.data;
    $('field-truck_id').innerHTML=optionList(trucksForOrigin,'truck_id',t=>`${t.truck_id} — Unit ${t.unit_number||'-'}`);
    if(!trucksForOrigin.length) $('field-truck_id').innerHTML='<option value="">No truck recorded for this origin</option>';
  } catch(e) { $('field-truck_id').innerHTML='<option value="">Could not load trucks</option>'; }
}
function updateRoute() {
  const route=lookups.routes.find(r=>r.origin_city===$('field-origin_city').value && r.destination_city===$('field-destination_city').value);
  $('field-route_id').value=route?.route_id||'';
}
function updateTruckDetails() {
  const t=trucksForOrigin.find(x=>x.truck_id===$('field-truck_id').value);
  $('field-unit_number').value=t?.unit_number||''; $('field-model_year').value=t?.model_year||'';
  $('field-fuel_type').value=t?.fuel_type||''; $('field-truck_status').value=t?.truck_status||'';
}

async function openCreateModal() {
  editingId=null; $('shipmentForm').reset();
  await loadLookups(); buildForm();
  $('modalTitle').textContent='New Shipment'; $('saveShipmentBtn').textContent='Save Shipment';
  $('formError').classList.add('hidden'); $('shipmentModal').classList.remove('hidden');
  $('field-shipment_date').value=new Date().toISOString().slice(0,10);
}

async function openEditModal(id) {
  const row=shipments.find(item=>String(item.shipment_id)===String(id)); if(!row) return;
  editingId=id; await loadLookups(); buildForm(); $('shipmentForm').reset();
  $('field-customer_id').value=row.customer_id; $('field-customer_id').dispatchEvent(new Event('change'));
  $('field-driver_id').value=row.driver_id; $('field-driver_id').dispatchEvent(new Event('change'));
  $('field-origin_city').value=row.origin_city; await updateDestinationsAndTrucks();
  $('field-destination_city').value=row.destination_city; updateRoute();
  $('field-truck_id').value=row.truck_id; updateTruckDetails();
  ['shipment_date','shipment_type','cargo_weight_kg','actual_distance_km','actual_duration_hours','shipment_revenue'].forEach(k=>$(`field-${k}`).value=row[k]??'');
  $('modalTitle').textContent=`Edit ${String(id)}`; $('saveShipmentBtn').textContent='Save Changes';
  $('formError').classList.add('hidden'); $('shipmentModal').classList.remove('hidden');
}
function closeShipmentModal() { $('shipmentModal').classList.add('hidden'); editingId=null; }
function getFormRecord() {
  const keys=['customer_id','truck_id','driver_id','route_id','shipment_date','shipment_type','cargo_weight_kg','actual_distance_km','actual_duration_hours','shipment_revenue'];
  return Object.fromEntries(keys.map(k=>[k,$(`field-${k}`).value.trim()]));
}
async function saveShipment(event) {
  event.preventDefault(); const record=getFormRecord(); const error=$('formError');
  if(!record.customer_id||!record.truck_id||!record.driver_id||!record.route_id||!record.shipment_date) {
    error.textContent='Please complete all required fields and select a truck available for the chosen origin city.'; error.classList.remove('hidden'); return;
  }
  try {
    if(editingId!==null) { await apiRequest('PUT',record,editingId); showToast('Shipment updated successfully.'); }
    else { const result=await apiRequest('POST',record); showToast(`Shipment ${result.shipment_id} created successfully.`); }
    closeShipmentModal(); await loadShipments();
  } catch(err) { error.textContent=err.message; error.classList.remove('hidden'); }
}

function openDeleteModal(id) {
  deletingId = id;
  $("confirmText").textContent = `Are you sure you want to delete ${String(id)}? This action cannot be undone.`;
  $("confirmModal").classList.remove("hidden");
}

async function confirmDelete() {
  try {
    await apiRequest("DELETE", null, deletingId);
    $("confirmModal").classList.add("hidden");
    showToast(`Shipment SHP-${String(deletingId).padStart(4, "0")} deleted successfully.`);
    deletingId = null;
    await loadShipments();
  } catch (err) {
    showToast(err.message, true);
  }
}

function showToast(message, isError = false) {
  const toast = $("toast");
  toast.textContent = message;
  toast.style.background = isError ? "#9f2938" : "#173d32";
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 3000);
}

function exportCSV() {
  const rows = getFilteredShipments();
  if (!rows.length) {
    showToast("There are no shipments to export.", true);
    return;
  }
  const csvEscape = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const header = fields.map(field => field.key);
  const lines = [header.map(csvEscape).join(","), ...rows.map(row => header.map(key => csvEscape(row[key])).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "fleetfuel-shipments.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("CSV export created.");
}

async function clearAllData() {
  if (!shipments.length) {
    showToast("There are no shipment records to clear.", true);
    return;
  }
  const confirmed = window.confirm("Delete ALL shipment records from the database? This cannot be undone.");
  if (!confirmed) return;
  try {
    await apiRequest("DELETE", null, "all");
    await loadShipments();
    showToast("All shipment records deleted from the database.");
  } catch (err) {
    showToast(err.message, true);
  }
}

function startNewShipment() {
  navigateTo("shipments");
  openCreateModal();
}

$("addShipmentBtn").addEventListener("click", startNewShipment);
$("addShipmentBtn2").addEventListener("click", startNewShipment);
$("emptyAddBtn").addEventListener("click", startNewShipment);
$("closeModalBtn").addEventListener("click", closeShipmentModal);
$("cancelModalBtn").addEventListener("click", closeShipmentModal);
$("shipmentForm").addEventListener("submit", saveShipment);
$("cancelDeleteBtn").addEventListener("click", () => $("confirmModal").classList.add("hidden"));
$("confirmDeleteBtn").addEventListener("click", confirmDelete);
$("searchInput").addEventListener("input", renderTable);
$("truckStatusFilter").addEventListener("change", renderTable);
$("shipmentTypeFilter").addEventListener("change", renderTable);
$("resetFiltersBtn").addEventListener("click", () => {
  $("searchInput").value = "";
  $("truckStatusFilter").value = "";
  $("shipmentTypeFilter").value = "";
  renderTable();
});
$("exportBtn").addEventListener("click", exportCSV);
$("clearDataBtn").addEventListener("click", clearAllData);

$("shipmentTableBody").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  if (button.dataset.action === "edit") openEditModal(id);
  if (button.dataset.action === "delete") openDeleteModal(id);
});

$("shipmentModal").addEventListener("click", event => {
  if (event.target === $("shipmentModal")) closeShipmentModal();
});
$("confirmModal").addEventListener("click", event => {
  if (event.target === $("confirmModal")) $("confirmModal").classList.add("hidden");
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeShipmentModal();
    $("confirmModal").classList.add("hidden");
  }
});

document.querySelectorAll(".nav-link[data-page]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    navigateTo(link.dataset.page);
  });
});
$("dashboardAddBtn").addEventListener("click", startNewShipment);

navigateTo(location.hash.slice(1) || "dashboard");
loadLookups().then(buildForm).catch(console.error);
loadShipments();
