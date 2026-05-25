// Gym LocalStorage Manager
const STORAGE_KEYS = {
  MEMBERS: 'gym_members',
  ATTENDANCE: 'gym_attendance',
  EXPENSES: 'gym_expenses',
  PAYMENTS: 'gym_payments',
  SETTINGS: 'gym_settings',
  SESSION: 'gym_session',
};

function getItem(key) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : null;
}

function setItem(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Members
export function getMembers() {
  return getItem(STORAGE_KEYS.MEMBERS) || [];
}

export function saveMember(member) {
  const members = getMembers();
  const existing = members.findIndex(m => m.id === member.id);
  if (existing >= 0) {
    members[existing] = { ...members[existing], ...member };
  } else {
    member.id = member.id || generateId();
    member.createdAt = member.createdAt || new Date().toISOString();
    members.push(member);
  }
  setItem(STORAGE_KEYS.MEMBERS, members);
  return member;
}

export function deleteMember(id) {
  const members = getMembers().filter(m => m.id !== id);
  setItem(STORAGE_KEYS.MEMBERS, members);
  // Also remove attendance records
  const attendance = getAttendance().filter(a => a.memberId !== id);
  setItem(STORAGE_KEYS.ATTENDANCE, attendance);
}

export function getMemberById(id) {
  return getMembers().find(m => m.id === id);
}

// Attendance
export function getAttendance() {
  return getItem(STORAGE_KEYS.ATTENDANCE) || [];
}

export function recordAttendance(memberId, customDate = null, exerciseType = null) {
  const attendance = getAttendance();
  const date = customDate || new Date().toISOString().split('T')[0];
  const alreadyRecorded = attendance.find(
    a => a.memberId === memberId && a.date === date
  );
  if (alreadyRecorded) return { success: false, message: 'تم تسجيل الحضور مسبقاً في هذا اليوم' };

  const record = {
    id: generateId(),
    memberId,
    date,
    time: customDate ? '00:00' : new Date().toLocaleTimeString('ar-EG'),
    timestamp: customDate ? new Date(customDate).toISOString() : new Date().toISOString(),
    manual: !!customDate,
    exerciseType: exerciseType || null,
  };
  attendance.push(record);
  setItem(STORAGE_KEYS.ATTENDANCE, attendance);

  // Update member sessions used
  const member = getMemberById(memberId);
  if (member) {
    member.sessionsUsed = (member.sessionsUsed || 0) + 1;
    saveMember(member);
  }

  return { success: true, record };
}

// Get members expiring within N days
export function getMembersNearExpiry(days = 3) {
  const now = new Date();
  return getMembers().filter(m => {
    if (!m.endDate) return false;
    const end = new Date(m.endDate);
    const diff = (end - now) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= days;
  });
}

// Send WhatsApp message helper (opens wa.me link)
export function sendWhatsAppMessage(phone, message) {
  if (!phone) return false;
  const cleaned = phone.replace(/\D/g, '');
  const waPhone = cleaned.startsWith('0') ? '2' + cleaned : cleaned;
  window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`, '_blank');
  return true;
}

export function deleteAttendanceRecord(recordId) {
  const attendance = getAttendance();
  const record = attendance.find(a => a.id === recordId);
  setItem(STORAGE_KEYS.ATTENDANCE, attendance.filter(a => a.id !== recordId));
  // Update member sessions used
  if (record) {
    const member = getMemberById(record.memberId);
    if (member && member.sessionsUsed > 0) {
      member.sessionsUsed = (member.sessionsUsed || 1) - 1;
      saveMember(member);
    }
  }
}

// Expenses
export function getExpenses() {
  return getItem(STORAGE_KEYS.EXPENSES) || [];
}

export function saveExpense(expense) {
  const expenses = getExpenses();
  expense.id = expense.id || generateId();
  expense.date = expense.date || new Date().toISOString().split('T')[0];
  const existing = expenses.findIndex(e => e.id === expense.id);
  if (existing >= 0) {
    expenses[existing] = expense;
  } else {
    expenses.push(expense);
  }
  setItem(STORAGE_KEYS.EXPENSES, expenses);
  return expense;
}

export function deleteExpense(id) {
  const expenses = getExpenses().filter(e => e.id !== id);
  setItem(STORAGE_KEYS.EXPENSES, expenses);
}

// Settings
export function getSettings() {
  return getItem(STORAGE_KEYS.SETTINGS) || {
    gymName: 'PowerFit Gym',
    sessionTimeout: 30,
    enableSounds: true,
    enableAnimations: true,
  };
}

export function saveSettings(settings) {
  setItem(STORAGE_KEYS.SETTINGS, settings);
}

// Session
export function getSession() {
  const session = getItem(STORAGE_KEYS.SESSION);
  if (!session) return null;
  const timeout = (getSettings().sessionTimeout || 30) * 60 * 1000;
  if (Date.now() - session.loginTime > timeout) {
    clearSession();
    return null;
  }
  return session;
}

export function saveSession() {
  setItem(STORAGE_KEYS.SESSION, { loginTime: Date.now(), loggedIn: true });
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

// Backup
export function exportData() {
  return JSON.stringify({
    members: getMembers(),
    attendance: getAttendance(),
    expenses: getExpenses(),
    settings: getSettings(),
    exportDate: new Date().toISOString(),
  }, null, 2);
}

export function importData(jsonString) {
  const data = JSON.parse(jsonString);
  if (data.members) setItem(STORAGE_KEYS.MEMBERS, data.members);
  if (data.attendance) setItem(STORAGE_KEYS.ATTENDANCE, data.attendance);
  if (data.expenses) setItem(STORAGE_KEYS.EXPENSES, data.expenses);
  if (data.settings) setItem(STORAGE_KEYS.SETTINGS, data.settings);
  return true;
}

export function resetAllData() {
  Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
}

// Helpers
function generateId() {
  return 'M' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
}

// Stats helpers
export function getStats() {
  const members = getMembers();
  const attendance = getAttendance();
  const expenses = getExpenses();
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const activeMembers = members.filter(m => {
    if (!m.endDate) return false;
    return new Date(m.endDate) >= now;
  });

  const expiredMembers = members.filter(m => {
    if (!m.endDate) return true;
    return new Date(m.endDate) < now;
  });

  const nearExpiry = members.filter(m => {
    if (!m.endDate) return false;
    const end = new Date(m.endDate);
    const diff = (end - now) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  });

  const todayAttendance = attendance.filter(a => a.date === today);

  const totalRevenue = members.reduce((sum, m) => sum + (parseFloat(m.paid) || 0), 0);
  const monthlyRevenue = members
    .filter(m => m.createdAt && m.createdAt.startsWith(thisMonth))
    .reduce((sum, m) => sum + (parseFloat(m.paid) || 0), 0);

  const totalExpenses = expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const monthlyExpenses = expenses
    .filter(e => e.date && e.date.startsWith(thisMonth))
    .reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  const todayRevenue = members
    .filter(m => m.createdAt && m.createdAt.startsWith(today))
    .reduce((sum, m) => sum + (parseFloat(m.paid) || 0), 0);

  const totalRemaining = members.reduce((sum, m) => sum + (parseFloat(m.remaining) || 0), 0);

  // Most attending members
  const attendanceCount = {};
  attendance.forEach(a => {
    attendanceCount[a.memberId] = (attendanceCount[a.memberId] || 0) + 1;
  });
  const topAttenders = Object.entries(attendanceCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => {
      const member = getMemberById(id);
      return { member, count };
    })
    .filter(item => item.member);

  return {
    totalMembers: members.length,
    activeMembers: activeMembers.length,
    expiredMembers: expiredMembers.length,
    nearExpiry: nearExpiry.length,
    todayAttendance: todayAttendance.length,
    totalRevenue,
    monthlyRevenue,
    todayRevenue,
    totalExpenses,
    monthlyExpenses,
    profit: totalRevenue - totalExpenses,
    monthlyProfit: monthlyRevenue - monthlyExpenses,
    totalRemaining,
    topAttenders,
    nearExpiryMembers: nearExpiry,
  };
}

export const SUBSCRIPTION_TYPES = [
  { value: 'weights_8', label: 'حديد - 8 تمرينات', category: 'حديد', sessions: 8 },
  { value: 'weights_12', label: 'حديد - 12 تمرينة', category: 'حديد', sessions: 12 },
  { value: 'weights_16', label: 'حديد - 16 تمرينة', category: 'حديد', sessions: 16 },
  { value: 'weights_24', label: 'حديد - 24 تمرينة', category: 'حديد', sessions: 24 },
  { value: 'zumba_8', label: 'زومبا - 8 تمرينات', category: 'زومبا', sessions: 8 },
  { value: 'oriental_8', label: 'أورينتال - 8 تمرينات', category: 'أورينتال', sessions: 8 },
  { value: 'yoga_8', label: 'يوجا - 8 تمرينات', category: 'يوجا', sessions: 8 },
];

export const SUBSCRIPTION_PLANS = [
  { value: 'daily', label: 'يومي' },
  { value: 'weekly', label: 'أسبوعي' },
  { value: 'monthly', label: 'شهري' },
];