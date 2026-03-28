require('dotenv').config();
const express = require('express');
const path = require('path');
const mysql = require('mysql2/promise');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vigga_dashboard',
  waitForConnections: true,
  connectionLimit: 10
});

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

function localizeSensor(sensor) {
  const s = { ...sensor };
  if (s.type === 'Temperature') s.type = 'Nhiệt độ';
  if (s.type === 'Humidity') s.type = 'Độ ẩm';
  if (s.type === 'Water') s.type = 'Nước';
  if (s.type === 'Airflow') s.type = 'Thông gió';
  if (s.type === 'Gas') s.type = 'Khí';
  if (s.health === 'Good') s.health = 'Tốt';
  if (s.health === 'Warning') s.health = 'Cảnh báo';
  if (s.health === 'Watch') s.health = 'Theo dõi';
  return s;
}

function mergeSensorIntoBarns(barns, sensors) {
  const tempSensors = sensors.filter(s => String(s.type).toLowerCase().includes('nhiệt') || String(s.type).toLowerCase().includes('temp'));
  const humiditySensors = sensors.filter(s => String(s.type).toLowerCase().includes('ẩm') || String(s.type).toLowerCase().includes('humidity'));
  const waterSensors = sensors.filter(s => String(s.type).toLowerCase().includes('nước') || String(s.type).toLowerCase().includes('water'));
  const airflowSensors = sensors.filter(s => String(s.type).toLowerCase().includes('gió') || String(s.type).toLowerCase().includes('airflow'));
  return barns.map(barn => {
    const tempSensor = tempSensors.find(s => s.barn_name === barn.name);
    const humiditySensor = humiditySensors.find(s => s.barn_name === barn.name);
    const waterSensor = waterSensors.find(s => s.barn_name === barn.name);
    const airflowSensor = airflowSensors.find(s => s.barn_name === barn.name);
    const merged = { ...barn };
    if (tempSensor?.value) merged.temp = parseFloat(String(tempSensor.value).replace(/[^\d.]/g, '')) || barn.temp;
    if (humiditySensor?.value) merged.humidity = parseFloat(String(humiditySensor.value).replace(/[^\d.]/g, '')) || barn.humidity;
    merged.water = waterSensor?.value || '—';
    merged.airflow = airflowSensor?.value || '—';
    return merged;
  });
}

async function buildDashboard() {
  let barns = await query('SELECT * FROM barns ORDER BY id ASC');
  const alerts = await query('SELECT * FROM alerts ORDER BY id DESC');
  let sensors = await query('SELECT * FROM sensors ORDER BY id ASC');
  const cameras = await query('SELECT * FROM cameras ORDER BY id ASC');
  const aiVision = await query('SELECT * FROM ai_vision ORDER BY id DESC');
  const activities = await query('SELECT * FROM activities ORDER BY id DESC LIMIT 10');
  const users = await query('SELECT id, username, role FROM users ORDER BY id ASC');
  const production = await query('SELECT * FROM production_records ORDER BY record_date ASC');
  const finance = await query('SELECT * FROM financial_records ORDER BY record_date ASC');
  const prices = await query('SELECT * FROM product_prices ORDER BY applied_date DESC');
  const metrics = await query('SELECT * FROM performance_metrics ORDER BY metric_date ASC');

  sensors = sensors.filter(s => s.type !== 'Gas').map(localizeSensor);
  barns = mergeSensorIntoBarns(barns, sensors);

  const summary = {
    totalChickens: barns.reduce((a, b) => a + Number(b.chickens || 0), 0),
    activeBarns: barns.length,
    avgTemp: barns.length ? Math.round(barns.reduce((a, b) => a + Number(b.temp || 0), 0) / barns.length) : 0,
    avgHumidity: barns.length ? Math.round(barns.reduce((a, b) => a + Number(b.humidity || 0), 0) / barns.length) : 0,
    feedUsageKg: production.length ? production[production.length - 1].feed_used_kg : 820,
    warningCount: barns.filter(b => String(b.status).includes('Cảnh') || String(b.status).includes('Theo dõi')).length
  };

  const stats = metrics.length ? {
    mortalityRate: `${production[production.length - 1]?.mortality_rate || 5}%`,
    feedSaving: `${metrics[metrics.length - 1].cost_reduction_percent}%`,
    productivityIncrease: `${metrics[metrics.length - 1].productivity_growth_percent}%`,
    aiDetectionAccuracy: '93%'
  } : {
    mortalityRate: '5%', feedSaving: '12%', productivityIncrease: '15%', aiDetectionAccuracy: '93%'
  };

  return { summary, barns, alerts, stats, sensors, cameras, aiVision, activities, users, production, finance, prices, metrics };
}

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const rows = await query('SELECT id, username, role FROM users WHERE username = ? AND password = ?', [username, password]);
    if (!rows.length) return res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu' });
    res.json({ ok: true, user: rows[0] });
  } catch (err) { res.status(500).json({ message: 'MySQL error', error: err.message }); }
});

app.get('/api/dashboard', async (req, res) => {
  try { res.json(await buildDashboard()); }
  catch (err) { res.status(500).json({ message: 'MySQL error', error: err.message }); }
});

app.get('/api/barns', async (req, res) => {
  const barns = await query('SELECT * FROM barns ORDER BY id ASC');
  const sensors = (await query('SELECT * FROM sensors ORDER BY id ASC')).filter(s => s.type !== 'Gas').map(localizeSensor);
  res.json(mergeSensorIntoBarns(barns, sensors));
});
app.get('/api/alerts', async (req, res) => res.json(await query('SELECT * FROM alerts ORDER BY id DESC')));
app.get('/api/sensors', async (req, res) => {
  const sensors = await query('SELECT * FROM sensors ORDER BY id ASC');
  res.json(sensors.filter(s => s.type !== 'Gas').map(localizeSensor));
});
app.put('/api/sensors/:id', async (req, res) => {
  try {
    const { name, type, barn_name, value, health } = req.body;
    const id = req.params.id;
    const rawType = type === 'Nhiệt độ' ? 'Temperature' : type === 'Độ ẩm' ? 'Humidity' : type === 'Nước' ? 'Water' : type === 'Thông gió' ? 'Airflow' : type;
    const rawHealth = health === 'Tốt' ? 'Good' : health === 'Cảnh báo' ? 'Warning' : health === 'Theo dõi' ? 'Watch' : health;
    await query('UPDATE sensors SET name=?, type=?, barn_name=?, value=?, health=? WHERE id=?', [name, rawType, barn_name, value, rawHealth, id]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã cập nhật cảm biến ${name}`]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ message: 'Không cập nhật được cảm biến', error: err.message }); }
});
app.get('/api/cameras', async (req, res) => res.json(await query('SELECT * FROM cameras ORDER BY id ASC')));
app.get('/api/ai-vision', async (req, res) => res.json(await query('SELECT * FROM ai_vision ORDER BY id DESC')));
app.get('/api/activities', async (req, res) => res.json(await query('SELECT * FROM activities ORDER BY id DESC LIMIT 10')));
app.get('/api/users', async (req, res) => res.json(await query('SELECT id, username, role FROM users ORDER BY id ASC')));
app.get('/api/production', async (req, res) => res.json(await query('SELECT * FROM production_records ORDER BY record_date ASC')));
app.get('/api/finance', async (req, res) => res.json(await query('SELECT * FROM financial_records ORDER BY record_date ASC')));
app.get('/api/prices', async (req, res) => res.json(await query('SELECT * FROM product_prices ORDER BY applied_date DESC')));
app.get('/api/metrics', async (req, res) => res.json(await query('SELECT * FROM performance_metrics ORDER BY metric_date ASC')));

app.post('/api/users', async (req, res) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password || !role) return res.status(400).json({ message: 'Thiếu thông tin user' });
    const result = await query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, password, role]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã tạo user ${username}`]);
    res.json({ id: result.insertId, username, role });
  } catch (err) { res.status(500).json({ message: 'Không tạo được user', error: err.message }); }
});
app.put('/api/users/:id', async (req, res) => {
  try {
    const id = Number(req.params.id); const { role } = req.body;
    await query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã cập nhật role user #${id}`]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ message: 'Không cập nhật được user', error: err.message }); }
});
app.delete('/api/users/:id', async (req, res) => {
  try {
    const id = Number(req.params.id); const rows = await query('SELECT username FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'User không tồn tại' });
    if (rows[0].username === 'admin') return res.status(400).json({ message: 'Không được xóa tài khoản admin' });
    await query('DELETE FROM users WHERE id = ?', [id]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã xóa user ${rows[0].username}`]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ message: 'Không xóa được user', error: err.message }); }
});

app.post('/api/barns', async (req, res) => {
  try {
    const { name, chickens, temp, humidity, status } = req.body;
    const result = await query('INSERT INTO barns (name, chickens, temp, humidity, status) VALUES (?, ?, ?, ?, ?)', [name, chickens, temp, humidity, status]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã thêm ${name}`]);
    res.json({ id: result.insertId, ...req.body });
  } catch (err) { res.status(500).json({ message: 'Insert failed', error: err.message }); }
});
app.put('/api/barns/:id', async (req, res) => {
  try {
    const id = Number(req.params.id); const { name, chickens, temp, humidity, status } = req.body;
    await query('UPDATE barns SET name=?, chickens=?, temp=?, humidity=?, status=? WHERE id=?', [name, chickens, temp, humidity, status, id]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã cập nhật ${name}`]);
    res.json({ id, ...req.body });
  } catch (err) { res.status(500).json({ message: 'Update failed', error: err.message }); }
});
app.delete('/api/barns/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await query('DELETE FROM barns WHERE id = ?', [id]);
    await query('INSERT INTO activities (time, text) VALUES (?, ?)', [new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), `Đã xóa chuồng #${id}`]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ message: 'Delete failed', error: err.message }); }
});
app.post('/api/production', async (req, res) => { try { const { record_date, egg_quantity, meat_quantity_kg, mortality_rate, feed_used_kg } = req.body; const result = await query('INSERT INTO production_records (record_date, egg_quantity, meat_quantity_kg, mortality_rate, feed_used_kg) VALUES (?, ?, ?, ?, ?)', [record_date, egg_quantity, meat_quantity_kg, mortality_rate, feed_used_kg]); res.json({ id: result.insertId, ...req.body }); } catch (err) { res.status(500).json({ message: 'Không lưu được production', error: err.message }); } });
app.post('/api/finance', async (req, res) => { try { const { record_date, revenue, cost, profit, note } = req.body; const result = await query('INSERT INTO financial_records (record_date, revenue, cost, profit, note) VALUES (?, ?, ?, ?, ?)', [record_date, revenue, cost, profit, note]); res.json({ id: result.insertId, ...req.body }); } catch (err) { res.status(500).json({ message: 'Không lưu được finance', error: err.message }); } });
app.post('/api/prices', async (req, res) => { try { const { product_name, unit, price, applied_date } = req.body; const result = await query('INSERT INTO product_prices (product_name, unit, price, applied_date) VALUES (?, ?, ?, ?)', [product_name, unit, price, applied_date]); res.json({ id: result.insertId, ...req.body }); } catch (err) { res.status(500).json({ message: 'Không lưu được giá', error: err.message }); } });
app.put('/api/prices/:id', async (req, res) => { try { const id = Number(req.params.id); const { product_name, unit, price, applied_date } = req.body; await query('UPDATE product_prices SET product_name=?, unit=?, price=?, applied_date=? WHERE id=?', [product_name, unit, price, applied_date, id]); res.json({ ok: true }); } catch (err) { res.status(500).json({ message: 'Không sửa được giá', error: err.message }); } });
app.delete('/api/prices/:id', async (req, res) => { try { const id = Number(req.params.id); await query('DELETE FROM product_prices WHERE id=?', [id]); res.json({ ok: true }); } catch (err) { res.status(500).json({ message: 'Không xóa được giá', error: err.message }); } });
app.post('/api/metrics', async (req, res) => { try { const { metric_date, productivity_growth_percent, risk_reduction_percent, cost_reduction_percent } = req.body; const result = await query('INSERT INTO performance_metrics (metric_date, productivity_growth_percent, risk_reduction_percent, cost_reduction_percent) VALUES (?, ?, ?, ?)', [metric_date, productivity_growth_percent, risk_reduction_percent, cost_reduction_percent]); res.json({ id: result.insertId, ...req.body }); } catch (err) { res.status(500).json({ message: 'Không lưu được metrics', error: err.message }); } });

app.listen(PORT, () => console.log(`Vigga dashboard running at http://localhost:${PORT}`));