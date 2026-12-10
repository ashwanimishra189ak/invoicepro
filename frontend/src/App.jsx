import React, { useState, useEffect } from "react";
import {
  LayoutDashboard, FileText, Users, Settings, LogOut, Plus, Trash2,
  Printer, Download, Search, CheckCircle, Clock, AlertCircle, IndianRupee, X
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const PIE_COLORS = ["#10b981", "#f59e0b", "#ef4444"];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", businessName: "" });
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState("dashboard");
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [analytics, setAnalytics] = useState({
    totalBilled: 0, collected: 0, pending: 0, overdue: 0,
    statusBreakdown: [], monthlyRevenue: []
  });

  // Invoice form & filters
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invForm, setInvForm] = useState({
    clientName: "", clientEmail: "", clientGstin: "", gstRate: 18,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
    items: [{ description: "", quantity: 1, rate: 0 }]
  });

  // Client form
  const [clientForm, setClientForm] = useState({ name: "", email: "", phone: "", gstin: "", address: "" });

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    name: "", businessName: "", gstin: "", address: "", upiId: ""
  });
  const [settingsMsg, setSettingsMsg] = useState("");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  const loadAllData = async () => {
    if (!token) return;
    try {
      const [invRes, cliRes, anaRes, profRes] = await Promise.all([
        fetch(`${API}/invoices`, { headers }),
        fetch(`${API}/clients`, { headers }),
        fetch(`${API}/analytics`, { headers }),
        fetch(`${API}/auth/profile`, { headers })
      ]);
      if (invRes.status === 401) return handleLogout();
      const [invData, cliData, anaData, profData] = await Promise.all([
        invRes.json(), cliRes.json(), anaRes.json(), profRes.json()
      ]);
      setInvoices(Array.isArray(invData) ? invData : []);
      setClients(Array.isArray(cliData) ? cliData : []);
      setAnalytics(anaData);
      setUser(profData);
      setSettingsForm({
        name: profData.name || "",
        businessName: profData.businessName || "",
        gstin: profData.gstin || "",
        address: profData.address || "",
        upiId: profData.upiId || ""
      });
    } catch (err) {
      console.error("Load error:", err);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    const endpoint = authMode === "login" ? "login" : "register";
    try {
      const res = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || "Authentication failed");
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    } catch {
      setAuthError("Backend server se connect nahi ho pa raha.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
  };

  // --- INVOICE ACTIONS ---
  const handleSelectClient = (clientId) => {
    const c = clients.find((x) => x._id === clientId);
    if (c) {
      setInvForm({ ...invForm, clientName: c.name, clientEmail: c.email, clientGstin: c.gstin || "" });
    }
  };

  const createInvoice = async (e) => {
    e.preventDefault();
    await fetch(`${API}/invoices`, {
      method: "POST",
      headers,
      body: JSON.stringify(invForm)
    });
    setShowInvoiceForm(false);
    setInvForm({
      clientName: "", clientEmail: "", clientGstin: "", gstRate: 18,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
      items: [{ description: "", quantity: 1, rate: 0 }]
    });
    loadAllData();
  };

  const toggleStatus = async (id) => {
    await fetch(`${API}/invoices/${id}/status`, { method: "PATCH", headers });
    loadAllData();
  };

  const deleteInvoice = async (id) => {
    if (!confirm("Delete this invoice?")) return;
    await fetch(`${API}/invoices/${id}`, { method: "DELETE", headers });
    loadAllData();
  };

  const exportCSV = () => {
    const rows = [
      ["Invoice #", "Client", "Email", "Due Date", "Subtotal", "GST", "Total", "Status"],
      ...invoices.map((i) => [
        i.invoiceNumber, i.clientName, i.clientEmail, i.dueDate,
        i.subtotal, i.gstAmount, i.total, i.status
      ])
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "InvoicePro_Report.csv";
    a.click();
  };

  // --- CLIENT ACTIONS ---
  const createClient = async (e) => {
    e.preventDefault();
    await fetch(`${API}/clients`, { method: "POST", headers, body: JSON.stringify(clientForm) });
    setClientForm({ name: "", email: "", phone: "", gstin: "", address: "" });
    loadAllData();
  };

  const deleteClient = async (id) => {
    await fetch(`${API}/clients/${id}`, { method: "DELETE", headers });
    loadAllData();
  };

  // --- SETTINGS ACTION ---
  const saveSettings = async (e) => {
    e.preventDefault();
    await fetch(`${API}/auth/profile`, { method: "PUT", headers, body: JSON.stringify(settingsForm) });
    setSettingsMsg("Business profile saved successfully!");
    loadAllData();
    setTimeout(() => setSettingsMsg(""), 3000);
  };

  const today = new Date().toISOString().split("T")[0];
  const getDisplayStatus = (inv) => {
    if (inv.status === "Paid") return "Paid";
    return inv.dueDate < today ? "Overdue" : "Pending";
  };

  const filteredInvoices = invoices.filter((inv) => {
    const status = getDisplayStatus(inv);
    const matchesFilter = filter === "All" || status === filter;
    const matchesSearch =
      inv.clientName.toLowerCase().includes(search.toLowerCase()) ||
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // ================= AUTH SCREEN =================
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">InvoicePro</h1>
              <p className="text-xs text-slate-500">Freelancer GST Billing & Analytics SaaS</p>
            </div>
          </div>

          {authError && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 border border-red-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {authMode === "register" && (
              <>
                <input
                  required placeholder="Full Name"
                  className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                />
                <input
                  placeholder="Business / Studio Name"
                  className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={authForm.businessName} onChange={(e) => setAuthForm({ ...authForm, businessName: e.target.value })}
                />
              </>
            )}
            <input
              required type="email" placeholder="Email Address"
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            />
            <input
              required type="password" placeholder="Password"
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            />
            <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition">
              {authMode === "login" ? "Sign In to Dashboard" : "Create Free Account"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-6">
            {authMode === "login" ? "New to InvoicePro? " : "Already have an account? "}
            <button
              onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); }}
              className="text-indigo-600 font-semibold hover:underline"
            >
              {authMode === "login" ? "Create Account" : "Sign In"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ================= MAIN SAAS DASHBOARD =================
  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-800">
      {/* SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col justify-between p-5 print:hidden">
        <div>
          <div className="flex items-center gap-3 mb-8 px-2">
            <div className="bg-indigo-500 p-2 rounded-lg text-white"><FileText size={20} /></div>
            <div>
              <h1 className="font-bold text-lg text-white leading-tight">InvoicePro</h1>
              <p className="text-[11px] text-slate-400 truncate w-36">{user?.businessName}</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "invoices", label: "Invoices", icon: FileText },
              { id: "clients", label: "Clients", icon: Users },
              { id: "settings", label: "Business Settings", icon: Settings }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    tab === item.id ? "bg-indigo-600 text-white" : "hover:bg-slate-800 text-slate-300"
                  }`}
                >
                  <Icon size={18} /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-red-400 hover:bg-slate-800 transition"
        >
          <LogOut size={18} /> Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-8 overflow-y-auto print:p-0">
        {/* ---------- DASHBOARD TAB ---------- */}
        {tab === "dashboard" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Welcome back, {user?.name}</h2>
                <p className="text-sm text-slate-500">Here is your live billing & GST overview.</p>
              </div>
              <button
                onClick={() => { setTab("invoices"); setShowInvoiceForm(true); }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
              >
                <Plus size={16} /> New Invoice
              </button>
            </div>

            {/* KPI CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              {[
                { label: "Total Billed", val: analytics.totalBilled, icon: IndianRupee, color: "text-indigo-600 bg-indigo-50" },
                { label: "Collected (Paid)", val: analytics.collected, icon: CheckCircle, color: "text-emerald-600 bg-emerald-50" },
                { label: "Pending", val: analytics.pending, icon: Clock, color: "text-amber-600 bg-amber-50" },
                { label: "Overdue", val: analytics.overdue, icon: AlertCircle, color: "text-red-600 bg-red-50" }
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-semibold text-slate-500 uppercase">{card.label}</span>
                      <div className={`p-2 rounded-lg ${card.color}`}><Icon size={16} /></div>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">₹{Number(card.val || 0).toLocaleString("en-IN")}</p>
                  </div>
                );
              })}
            </div>

            {/* CHARTS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">Monthly Revenue (₹)</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.monthlyRevenue}>
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="amount" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">Invoice Status</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={analytics.statusBreakdown} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                        {analytics.statusBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------- INVOICES TAB ---------- */}
        {tab === "invoices" && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <h2 className="text-2xl font-bold text-slate-900">Invoices ({invoices.length})</h2>
              <div className="flex gap-3">
                <button onClick={exportCSV} className="border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                  <Download size={16} /> Export CSV
                </button>
                <button onClick={() => setShowInvoiceForm(!showInvoiceForm)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                  <Plus size={16} /> {showInvoiceForm ? "Close Form" : "Create Invoice"}
                </button>
              </div>
            </div>

            {showInvoiceForm && (
              <form onSubmit={createInvoice} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg">New GST Invoice</h3>
                  {clients.length > 0 && (
                    <select
                      onChange={(e) => handleSelectClient(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                      defaultValue=""
                    >
                      <option value="" disabled>Auto-fill from Saved Clients...</option>
                      {clients.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input required placeholder="Client Name" className="border rounded-lg px-3 py-2 text-sm"
                    value={invForm.clientName} onChange={(e) => setInvForm({ ...invForm, clientName: e.target.value })} />
                  <input required type="email" placeholder="Client Email" className="border rounded-lg px-3 py-2 text-sm"
                    value={invForm.clientEmail} onChange={(e) => setInvForm({ ...invForm, clientEmail: e.target.value })} />
                  <input placeholder="Client GSTIN (Optional)" className="border rounded-lg px-3 py-2 text-sm"
                    value={invForm.clientGstin} onChange={(e) => setInvForm({ ...invForm, clientGstin: e.target.value })} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-500">Due Date</label>
                    <input required type="date" className="w-full border rounded-lg px-3 py-2 text-sm"
                      value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">GST Rate (%)</label>
                    <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm"
                      value={invForm.gstRate} onChange={(e) => setInvForm({ ...invForm, gstRate: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-600 uppercase">Line Items</label>
                    <button type="button" onClick={() => setInvForm({ ...invForm, items: [...invForm.items, { description: "", quantity: 1, rate: 0 }] })}
                      className="text-xs text-indigo-600 font-semibold">+ Add Item</button>
                  </div>
                  {invForm.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input required placeholder="Service / Description" className="col-span-6 border rounded-lg px-3 py-2 text-sm"
                        value={item.description}
                        onChange={(e) => {
                          const items = [...invForm.items]; items[idx].description = e.target.value;
                          setInvForm({ ...invForm, items });
                        }} />
                      <input required type="number" min="1" placeholder="Qty" className="col-span-2 border rounded-lg px-3 py-2 text-sm"
                        value={item.quantity}
                        onChange={(e) => {
                          const items = [...invForm.items]; items[idx].quantity = e.target.value;
                          setInvForm({ ...invForm, items });
                        }} />
                      <input required type="number" min="0" placeholder="Rate (₹)" className="col-span-4 border rounded-lg px-3 py-2 text-sm"
                        value={item.rate}
                        onChange={(e) => {
                          const items = [...invForm.items]; items[idx].rate = e.target.value;
                          setInvForm({ ...invForm, items });
                        }} />
                    </div>
                  ))}
                </div>

                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg text-sm font-semibold">
                  Generate GST Invoice
                </button>
              </form>
            )}

            {/* SEARCH & FILTER */}
            <div className="flex flex-wrap justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  placeholder="Search client or invoice #..."
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  value={search} onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                {["All", "Paid", "Pending", "Overdue"].map((f) => (
                  <button key={f} onClick={() => setFilter(f)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                      filter === f ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-600"
                    }`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* INVOICE TABLE */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="p-4">Invoice #</th>
                    <th className="p-4">Client</th>
                    <th className="p-4">Due Date</th>
                    <th className="p-4">Total (Incl. GST)</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((inv) => {
                    const status = getDisplayStatus(inv);
                    const badge =
                      status === "Paid" ? "bg-emerald-100 text-emerald-700" :
                      status === "Overdue" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700";
                    return (
                      <tr key={inv._id} className="hover:bg-slate-50">
                        <td className="p-4 font-semibold text-indigo-600">{inv.invoiceNumber}</td>
                        <td className="p-4">
                          <div className="font-medium text-slate-900">{inv.clientName}</div>
                          <div className="text-xs text-slate-500">{inv.clientEmail}</div>
                        </td>
                        <td className="p-4 text-slate-600">{inv.dueDate}</td>
                        <td className="p-4 font-bold">₹{Number(inv.total).toLocaleString("en-IN")}</td>
                        <td className="p-4">
                          <button onClick={() => toggleStatus(inv._id)} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badge}`}>
                            {status}
                          </button>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button onClick={() => setSelectedInvoice(inv)} className="text-slate-600 hover:text-indigo-600" title="View / Print">
                            <Printer size={17} />
                          </button>
                          <button onClick={() => deleteInvoice(inv._id)} className="text-slate-400 hover:text-red-600" title="Delete">
                            <Trash2 size={17} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredInvoices.length === 0 && (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">No invoices found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ---------- CLIENTS TAB ---------- */}
        {tab === "clients" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Clients Directory</h2>
            <form onSubmit={createClient} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
              <input required placeholder="Client Name" className="border rounded-lg px-3 py-2 text-sm"
                value={clientForm.name} onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })} />
              <input required type="email" placeholder="Email" className="border rounded-lg px-3 py-2 text-sm"
                value={clientForm.email} onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })} />
              <input placeholder="Phone" className="border rounded-lg px-3 py-2 text-sm"
                value={clientForm.phone} onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })} />
              <input placeholder="GSTIN" className="border rounded-lg px-3 py-2 text-sm"
                value={clientForm.gstin} onChange={(e) => setClientForm({ ...clientForm, gstin: e.target.value })} />
              <input placeholder="Address" className="border rounded-lg px-3 py-2 text-sm"
                value={clientForm.address} onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })} />
              <button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold">
                + Add Client
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {clients.map((c) => (
                <div key={c._id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-slate-900">{c.name}</h4>
                    <p className="text-xs text-slate-500">{c.email}</p>
                    {c.phone && <p className="text-xs text-slate-500 mt-1">📞 {c.phone}</p>}
                    {c.gstin && <p className="text-xs text-indigo-600 font-medium mt-1">GSTIN: {c.gstin}</p>}
                  </div>
                  <button onClick={() => deleteClient(c._id)} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---------- SETTINGS TAB ---------- */}
        {tab === "settings" && (
          <div className="max-w-xl space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Business Profile & Branding</h2>
            {settingsMsg && <div className="bg-emerald-50 text-emerald-700 p-3 rounded-lg text-sm border border-emerald-200">{settingsMsg}</div>}
            <form onSubmit={saveSettings} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500">Your Name</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  value={settingsForm.name} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Business / Studio Name</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  value={settingsForm.businessName} onChange={(e) => setSettingsForm({ ...settingsForm, businessName: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Your GSTIN</label>
                <input placeholder="e.g., 29ABCDE1234F1Z5" className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  value={settingsForm.gstin} onChange={(e) => setSettingsForm({ ...settingsForm, gstin: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">UPI ID (Printed on Invoices)</label>
                <input placeholder="e.g., studio@okaxis" className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  value={settingsForm.upiId} onChange={(e) => setSettingsForm({ ...settingsForm, upiId: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Business Address</label>
                <textarea rows="2" className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  value={settingsForm.address} onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })} />
              </div>
              <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg text-sm font-semibold">
                Save Business Profile
              </button>
            </form>
          </div>
        )}
      </main>

      {/* ---------- PRINTABLE BRANDED INVOICE MODAL ---------- */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 print:static print:bg-white print:p-0">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl print:shadow-none">
            <div className="flex justify-between items-start border-b pb-6 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-indigo-600">{user?.businessName || "InvoicePro"}</h2>
                {user?.gstin && <p className="text-xs text-slate-500">GSTIN: {user.gstin}</p>}
                {user?.address && <p className="text-xs text-slate-500">{user.address}</p>}
              </div>
              <div className="text-right">
                <span className="text-xs font-bold uppercase text-slate-400">Tax Invoice</span>
                <p className="text-lg font-bold">{selectedInvoice.invoiceNumber}</p>
                <p className="text-xs text-slate-500">Due: {selectedInvoice.dueDate}</p>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-xs uppercase font-bold text-slate-400">Billed To</p>
              <p className="font-bold text-slate-900">{selectedInvoice.clientName}</p>
              <p className="text-sm text-slate-600">{selectedInvoice.clientEmail}</p>
              {selectedInvoice.clientGstin && <p className="text-xs text-slate-500">GSTIN: {selectedInvoice.clientGstin}</p>}
            </div>

            <table className="w-full text-sm mb-6">
              <thead className="border-b text-slate-500 text-xs uppercase">
                <tr>
                  <th className="py-2 text-left">Description</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {selectedInvoice.items.map((item, i) => (
                  <tr key={i}>
                    <td className="py-2.5">{item.description}</td>
                    <td className="py-2.5 text-right">{item.quantity}</td>
                    <td className="py-2.5 text-right">₹{item.rate}</td>
                    <td className="py-2.5 text-right font-medium">₹{item.quantity * item.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t pt-4 space-y-1 text-sm text-right">
              <p>Subtotal: <strong>₹{selectedInvoice.subtotal}</strong></p>
              <p>GST ({selectedInvoice.gstRate}%): <strong>₹{selectedInvoice.gstAmount}</strong></p>
              <p className="text-lg text-indigo-600 font-bold pt-1">Grand Total: ₹{selectedInvoice.total}</p>
            </div>

            {user?.upiId && (
              <div className="mt-6 p-3 bg-slate-50 rounded-lg text-xs text-slate-600">
                <strong>Payment Info:</strong> Pay via UPI to <span className="font-mono font-bold text-slate-900">{user.upiId}</span>
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6 print:hidden">
              <button onClick={() => setSelectedInvoice(null)} className="px-4 py-2 border rounded-lg text-sm flex items-center gap-1">
                <X size={16} /> Close
              </button>
              <button onClick={() => window.print()} className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2">
                <Printer size={16} /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}