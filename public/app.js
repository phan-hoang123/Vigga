let editingBarnId = null;
let currentUsers = [];
let currentBarns = [];
let currentRole = 'Administrator';
let currentSensors = [];
let currentPrices = [];

async function api(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    let message = 'API_ERROR';
    try {
      const data = await res.json();
      message = data.message || message;
    } catch {}
    throw new Error(message);
  }
  return res.json();
}

function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

async function loginAndRedirect() {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      document.getElementById('loginMsg').textContent = 'Sai tài khoản hoặc mật khẩu';
      return;
    }
    const data = await res.json();
    localStorage.setItem('vigga_logged_in', '1');
    localStorage.setItem('vigga_user', data.user.username);
    localStorage.setItem('vigga_role', data.user.role);
    window.location.href = 'dashboard.html';
  } catch {
    document.getElementById('loginMsg').textContent = 'Không kết nối được backend';
  }
}

function requireAuth() {
  if (localStorage.getItem('vigga_logged_in') !== '1') {
    window.location.href = 'login.html';
  }
  currentRole = localStorage.getItem('vigga_role') || 'Administrator';
}

function logout() {
  localStorage.removeItem('vigga_logged_in');
  localStorage.removeItem('vigga_user');
  localStorage.removeItem('vigga_role');
  window.location.href = 'login.html';
}

function applyLayout(roleOnly = false) {
  const roleBadge = document.getElementById('roleBadge');
  const userName = document.getElementById('userName');
  if (roleBadge) roleBadge.textContent = currentRole;
  if (userName) userName.textContent = localStorage.getItem('vigga_user') || 'admin';
  if (roleOnly && currentRole === 'Viewer') {
    document.querySelectorAll('button').forEach(btn => {
      if (!btn.classList.contains('secondary')) btn.disabled = true;
    });
  }
}

async function getDashboardData() {
  return await api('/api/dashboard');
}

function renderSummary(summary) {
  const cards = [
    ['Tổng đàn gà', summary.totalChickens],
    ['Chuồng hoạt động', summary.activeBarns],
    ['Nhiệt độ TB', summary.avgTemp + '°C'],
    ['Độ ẩm TB', summary.avgHumidity + '%'],
    ['Thức ăn/ngày', summary.feedUsageKg + ' kg'],
    ['Cảnh báo', summary.warningCount]
  ];
  document.getElementById('summaryCards').innerHTML = cards.map(([label, value]) => `<div class="card"><h4>${label}</h4><div class="value">${value}</div></div>`).join('');
}
function renderBarns(barns) {
  currentBarns = barns;
  const keyword = (document.getElementById('barnSearch')?.value || '').toLowerCase();
  const filtered = barns.filter(b => b.name.toLowerCase().includes(keyword));
  document.getElementById('barnTable').innerHTML = filtered.length ? `<table><thead><tr><th>Tên chuồng</th><th>Số lượng</th><th>Nhiệt độ</th><th>Độ ẩm</th><th>Nước</th><th>Thông gió</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${filtered.map(b => `<tr><td>${b.name}</td><td>${b.chickens}</td><td>${b.temp}°C</td><td>${b.humidity}%</td><td>${b.water || '—'}</td><td>${b.airflow || '—'}</td><td><span class="status ${b.status.includes('Ổn') ? 'ok' : b.status.includes('Cảnh') ? 'warn' : 'watch'}">${b.status}</span></td><td><button onclick='editBarn(${JSON.stringify(b)})'>Sửa</button><button onclick='deleteBarn(${b.id})'>Xóa</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Không có chuồng nào khớp tìm kiếm</div>';
}
function renderUsers(users) {
  currentUsers = users;
  const keyword = (document.getElementById('userSearch')?.value || '').toLowerCase();
  const filtered = users.filter(u => u.username.toLowerCase().includes(keyword));
  document.getElementById('usersTable').innerHTML = filtered.length ? `<table><thead><tr><th>ID</th><th>Username</th><th>Role</th><th>Thao tác</th></tr></thead><tbody>${filtered.map(u => `<tr><td>${u.id}</td><td>${u.username}</td><td><select onchange="changeUserRole(${u.id}, this.value)"><option ${u.role === 'Administrator' ? 'selected' : ''}>Administrator</option><option ${u.role === 'Farm Manager' ? 'selected' : ''}>Farm Manager</option><option ${u.role === 'Viewer' ? 'selected' : ''}>Viewer</option></select></td><td><button onclick='deleteUser(${u.id}, "${u.username}")'>Xóa</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Không có user nào khớp tìm kiếm</div>';
}
function renderAlerts(alerts) { document.getElementById('alertsList').innerHTML = alerts.map(a => `<div class="alert ${a.level.toLowerCase()}"><strong>${a.level}</strong> - ${a.message}<br><small>${a.time}</small></div>`).join(''); }
function renderStats(stats) { document.getElementById('stats').innerHTML = `<div class="stat-grid"><div class="stat-item"><div class="big">${stats.mortalityRate}</div><div>Tỷ lệ hao hụt</div></div><div class="stat-item"><div class="big">${stats.feedSaving}</div><div>Tiết kiệm thức ăn</div></div><div class="stat-item"><div class="big">${stats.productivityIncrease}</div><div>Tăng năng suất</div></div><div class="stat-item"><div class="big">${stats.aiDetectionAccuracy}</div><div>Độ chính xác AI</div></div></div>`; }
function renderSensors(sensors) {
  currentSensors = sensors;
  document.getElementById('sensorList').innerHTML = sensors.map(s => `<div class="sensor ${s.health === 'Tốt' ? 'good' : s.health === 'Cảnh báo' ? 'warning' : 'warning'}"><strong>${s.name}</strong><br><small>${s.type} • ${s.barn_name || 'Chưa gán chuồng'} • ${s.value} • ${s.health}</small></div>`).join('');
  const select = document.getElementById('sensorSelect');
  if (select) {
    select.innerHTML = sensors.map(s => `<option value="${s.id}">${s.name} (${s.type})</option>`).join('');
    select.onchange = () => fillSensorForm(select.value);
    if (sensors.length) fillSensorForm(sensors[0].id);
  }
}
function fillSensorForm(sensorId) {
  const sensor = currentSensors.find(s => s.id === sensorId);
  if (!sensor) return;
  document.getElementById('sensorName').value = sensor.name || '';
  document.getElementById('sensorType').value = sensor.type || 'Nhiệt độ';
  document.getElementById('sensorBarn').value = sensor.barn_name || '';
  document.getElementById('sensorValue').value = sensor.value || '';
  document.getElementById('sensorHealth').value = sensor.health || 'Tốt';
}
function renderActivities(activities) { document.getElementById('activityFeed').innerHTML = activities.map(a => `<div class="activity"><time>${a.time}</time><div>${a.text}</div></div>`).join(''); }
function renderCameras(cameras) { document.getElementById('cameraGrid').innerHTML = cameras.map(c => `<div class="camera-card"><div class="camera-preview">${c.area} LIVE VIEW</div><div class="camera-meta"><strong>${c.name}</strong><br><small>${c.note}</small><br><span class="cam-status ${c.status.toLowerCase()}">${c.status}</span></div></div>`).join(''); }
function renderAiVision(items) { document.getElementById('aiVisionList').innerHTML = items.map(i => `<div class="vision-item"><strong>${i.title}</strong><br><small>${i.barn} • Confidence: ${i.confidence}</small></div>`).join(''); }
function renderTrend(trend) { const canvas = document.getElementById('trendCanvas'); const ctx = canvas.getContext('2d'); const width = canvas.width = canvas.offsetWidth; const height = canvas.height = 240; ctx.clearRect(0,0,width,height); ctx.strokeStyle='rgba(255,255,255,0.12)'; for(let i=0;i<5;i++){const y=30+i*40;ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(width-20,y);ctx.stroke();} ctx.beginPath();ctx.lineWidth=4;ctx.strokeStyle='#34d399'; trend.forEach((v,i)=>{const x=40+i*((width-80)/(trend.length-1));const y=height-30-v*2;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}); ctx.stroke(); trend.forEach((v,i)=>{const x=40+i*((width-80)/(trend.length-1));const y=height-30-v*2;ctx.fillStyle='#60a5fa';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#94a3b8';ctx.fillText('T'+(i+1),x-8,height-8);}); }
function renderProduction(items) { document.getElementById('productionTable').innerHTML = `<table><thead><tr><th>Ngày</th><th>Trứng</th><th>Thịt (kg)</th><th>Hao hụt %</th><th>Thức ăn (kg)</th></tr></thead><tbody>${items.map(i => `<tr><td>${i.record_date?.split('T')[0] || i.record_date}</td><td>${i.egg_quantity}</td><td>${i.meat_quantity_kg}</td><td>${i.mortality_rate}</td><td>${i.feed_used_kg}</td></tr>`).join('')}</tbody></table>`; }
function renderFinance(items) { document.getElementById('financeTable').innerHTML = `<table><thead><tr><th>Ngày</th><th>Doanh thu</th><th>Chi phí</th><th>Lợi nhuận</th><th>Ghi chú</th></tr></thead><tbody>${items.map(i => `<tr><td>${i.record_date?.split('T')[0] || i.record_date}</td><td>${i.revenue}</td><td>${i.cost}</td><td>${i.profit}</td><td>${i.note || ''}</td></tr>`).join('')}</tbody></table>`; }
function renderPrices(items) {
  currentPrices = items;
  const adminOnly = currentRole !== 'Administrator';
  document.getElementById('priceTable').innerHTML = `<table><thead><tr><th>Sản phẩm</th><th>Đơn vị</th><th>Giá</th><th>Ngày áp dụng</th><th>Thao tác</th></tr></thead><tbody>${items.map(i => `<tr><td>${i.product_name}</td><td>${i.unit}</td><td>${i.price}</td><td>${i.applied_date?.split('T')[0] || i.applied_date}</td><td>${adminOnly ? '<span class="muted">Chỉ Admin</span>' : `<button onclick='editPrice(${JSON.stringify(i)})'>Sửa</button><button onclick='deletePrice(${i.id})'>Xóa</button>`}</td></tr>`).join('')}</tbody></table>`;
}
function editPrice(item) {
  if (currentRole !== 'Administrator') return showToast('Chỉ Admin mới được sửa giá');
  document.getElementById('priceId').value = item.id;
  document.getElementById('productName').value = item.product_name;
  document.getElementById('productUnit').value = item.unit;
  document.getElementById('productPrice').value = item.price;
  document.getElementById('priceDate').value = (item.applied_date?.split('T')[0] || item.applied_date);
}
function resetPriceForm() {
  document.getElementById('priceId').value = '';
  document.getElementById('productName').value = 'Trứng gà';
  document.getElementById('productUnit').value = 'VND/kg';
  document.getElementById('productPrice').value = '';
  document.getElementById('priceDate').value = '';
}
function renderMetrics(items) { document.getElementById('metricsTable').innerHTML = `<table><thead><tr><th>Ngày</th><th>% tăng năng suất</th><th>% giảm rủi ro</th><th>% giảm chi phí</th></tr></thead><tbody>${items.map(i => `<tr><td>${i.metric_date?.split('T')[0] || i.metric_date}</td><td>${i.productivity_growth_percent}</td><td>${i.risk_reduction_percent}</td><td>${i.cost_reduction_percent}</td></tr>`).join('')}</tbody></table>`; }
function renderAnalyticsCards(data) { const latestMetric = data.metrics[data.metrics.length - 1] || { productivity_growth_percent: 0, risk_reduction_percent: 0, cost_reduction_percent: 0 }; const latestFinance = data.finance[data.finance.length - 1] || { revenue: 0, cost: 0, profit: 0 }; document.getElementById('analyticsCards').innerHTML = [`<div class="card"><h4>% tăng năng suất</h4><div class="value">${latestMetric.productivity_growth_percent}%</div></div><div class="card"><h4>% giảm rủi ro</h4><div class="value">${latestMetric.risk_reduction_percent}%</div></div><div class="card"><h4>% giảm chi phí</h4><div class="value">${latestMetric.cost_reduction_percent}%</div></div><div class="card"><h4>Doanh thu gần nhất</h4><div class="value">${latestFinance.revenue}</div></div><div class="card"><h4>Chi phí gần nhất</h4><div class="value">${latestFinance.cost}</div></div><div class="card"><h4>Lợi nhuận gần nhất</h4><div class="value">${latestFinance.profit}</div></div>`].join(''); }
function renderFinanceChart(items) { const canvas = document.getElementById('financeCanvas'); if (!canvas) return; const ctx = canvas.getContext('2d'); const width = canvas.width = canvas.offsetWidth; const height = canvas.height = 240; ctx.clearRect(0,0,width,height); ctx.strokeStyle='rgba(255,255,255,0.12)'; for(let i=0;i<5;i++){const y=30+i*40;ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(width-20,y);ctx.stroke();} const vals = items.map(i => Number(i.profit || 0)); const max = Math.max(...vals, 1); vals.forEach((v,i)=>{const barW=50; const gap=30; const x=40+i*(barW+gap); const h=(v/max)*150; ctx.fillStyle='#34d399'; ctx.fillRect(x,height-30-h,barW,h); ctx.fillStyle='#94a3b8'; ctx.fillText('T'+(i+1),x+15,height-8);}); }

function editBarn(barn) { editingBarnId = barn.id; document.getElementById('barnName').value = barn.name; document.getElementById('barnChickens').value = barn.chickens; document.getElementById('barnTemp').value = barn.temp; document.getElementById('barnHumidity').value = barn.humidity; document.getElementById('barnStatus').value = barn.status; }
function resetForm() { editingBarnId = null; ['barnName','barnChickens','barnTemp','barnHumidity'].forEach(id => document.getElementById(id).value=''); document.getElementById('barnStatus').value='Ổn định'; }
function resetUserForm() { document.getElementById('newUsername').value=''; document.getElementById('newPassword').value=''; document.getElementById('newRole').value='Administrator'; }

async function createUser() { const payload = { username: newUsername.value.trim(), password: newPassword.value.trim(), role: newRole.value }; if (!payload.username || !payload.password) return showToast('Nhập username và password trước đã'); try { await api('/api/users',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); resetUserForm(); await loadUsersPage(); showToast('Tạo user thành công'); } catch (err) { showToast('Không tạo được user. ' + err.message); } }
async function changeUserRole(id, role) { try { await api(`/api/users/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ role })}); showToast('Cập nhật role thành công'); } catch (err) { showToast('Không cập nhật được role. ' + err.message); await loadUsersPage(); } }
async function deleteUser(id, username) { if (!confirm(`Xóa user ${username}?`)) return; try { await api(`/api/users/${id}`, { method:'DELETE' }); await loadUsersPage(); showToast('Xóa user thành công'); } catch (err) { showToast('Không xóa được user. ' + err.message); } }
async function saveBarn() { const payload = { name: barnName.value, chickens: Number(barnChickens.value), temp: Number(barnTemp.value), humidity: Number(barnHumidity.value), status: barnStatus.value }; if (!payload.name) return showToast('Nhập tên chuồng trước đã'); try { const method = editingBarnId ? 'PUT' : 'POST'; const url = editingBarnId ? `/api/barns/${editingBarnId}` : '/api/barns'; await api(url,{ method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); resetForm(); await loadBarnsPage(); showToast('Lưu dữ liệu thành công'); } catch (err) { showToast('Không lưu được vào DB. ' + err.message); } }
async function deleteBarn(id) { if (!confirm('Xóa chuồng này nhé?')) return; try { await api(`/api/barns/${id}`, { method:'DELETE' }); await loadBarnsPage(); showToast('Xóa thành công'); } catch (err) { showToast('Không xóa được. ' + err.message); } }
async function saveSensor() { const id = document.getElementById('sensorSelect').value; const payload = { name: sensorName.value, type: sensorType.value, barn_name: sensorBarn.value, value: sensorValue.value, health: sensorHealth.value }; try { await api(`/api/sensors/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); showToast('Lưu cảm biến thành công'); await loadSensorsPage(); } catch (err) { showToast('Không lưu được cảm biến. ' + err.message); } }
async function createProduction() { const payload = { record_date: prodDate.value, egg_quantity: Number(eggQty.value), meat_quantity_kg: Number(meatQty.value), mortality_rate: Number(mortalityRate.value), feed_used_kg: Number(feedUsed.value) }; try { await api('/api/production',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); showToast('Lưu sản lượng thành công'); await loadProductionPage(); } catch (err) { showToast('Không lưu được sản lượng. ' + err.message); } }
async function createFinance() { const payload = { record_date: finDate.value, revenue: Number(revenue.value), cost: Number(cost.value), profit: Number(profit.value), note: note.value }; try { await api('/api/finance',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); showToast('Lưu tài chính thành công'); await loadFinancePage(); } catch (err) { showToast('Không lưu được tài chính. ' + err.message); } }
async function createOrUpdatePrice() { if (currentRole !== 'Administrator') return showToast('Chỉ Admin mới được sửa giá'); const id = document.getElementById('priceId').value; const payload = { product_name: productName.value, unit: productUnit.value, price: Number(productPrice.value), applied_date: priceDate.value }; try { if (id) await api(`/api/prices/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); else await api('/api/prices',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}); resetPriceForm(); showToast('Lưu giá thành công'); await loadFinancePage(); } catch (err) { showToast('Không lưu được giá. ' + err.message); } }
async function deletePrice(id) { if (currentRole !== 'Administrator') return showToast('Chỉ Admin mới được xóa giá'); if (!confirm('Xóa bản giá này?')) return; try { await api(`/api/prices/${id}`, { method:'DELETE' }); showToast('Xóa giá thành công'); await loadFinancePage(); } catch (err) { showToast('Không xóa được giá. ' + err.message); } }

async function loadDashboardPage(){ requireAuth(); applyLayout(); const data = await getDashboardData(); renderSummary(data.summary); renderStats(data.stats); renderActivities(data.activities); renderTrend(data.metrics.map(m => Number(m.productivity_growth_percent)) || [65,72,68,80]); }
async function loadBarnsPage(){ requireAuth(); applyLayout(true); const data = await getDashboardData(); renderBarns(data.barns); }
async function loadSensorsPage(){ requireAuth(); applyLayout(true); const data = await getDashboardData(); renderSensors(data.sensors); }
async function loadAlertsPage(){ requireAuth(); applyLayout(); const data = await getDashboardData(); renderAlerts(data.alerts); renderAiVision(data.aiVision); }
async function loadCameraPage(){ requireAuth(); applyLayout(); const data = await getDashboardData(); renderCameras(data.cameras); }
async function loadUsersPage(){ requireAuth(); applyLayout(true); const data = await getDashboardData(); renderUsers(data.users); }
async function loadProductionPage(){ requireAuth(); applyLayout(true); const data = await getDashboardData(); renderProduction(data.production); }
async function loadFinancePage(){ requireAuth(); applyLayout(true); const data = await getDashboardData(); renderFinance(data.finance); renderPrices(data.prices); if (currentRole !== 'Administrator') { document.querySelectorAll('#productName,#productUnit,#productPrice,#priceDate').forEach(el => el.disabled = true); } }
async function loadAnalyticsPage(){ requireAuth(); applyLayout(); const data = await getDashboardData(); renderAnalyticsCards(data); renderMetrics(data.metrics); renderFinanceChart(data.finance); }