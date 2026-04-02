import { useState, useEffect } from "react";
import { ReporteFusion } from "@/entities/ReporteFusion";
import * as RechartsPrimitive from "recharts";
import { format, subDays, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { Activity, Scissors, AlertTriangle, CheckCircle2, Trophy, BarChart3, TrendingUp, GitCompare } from "lucide-react";

const COLORS = ["#f97316", "#8b5cf6", "#3b82f6", "#10b981", "#ef4444", "#f59e0b"];

export default function FusionDashboard() {
  const [reportes, setReportes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));

  useEffect(() => {
    ReporteFusion.list("-fecha", 1000).then(data => { setReportes(data); setLoading(false); });
  }, []);

  const filtrados = reportes.filter((r) => {
    if (startDate && endDate && r.fecha) {
      const s = parseISO(startDate); const e = parseISO(endDate); const rf = parseISO(r.fecha);
      return rf >= s && rf <= e;
    }
    return true;
  });

  // KPIs
  const produccionNeta = filtrados.reduce((s, r) => s + (r.produccion_neta || 0), 0);
  const mufasCerradas = filtrados.filter(r => r.cierre_final).length;
  const totalHilos = filtrados.reduce((s, r) => s + (r.cantidad_hilos || 0), 0);
  const reaperturas = filtrados.filter(r => r.reapertura_detectada).length;

  // Ranking Técnico
  const statsTecnico = {};
  filtrados.forEach(r => {
    const n = r.fusionador_nombre || "Desconocido";
    if (!statsTecnico[n]) statsTecnico[n] = { nombre: n, mufas: 0, hilos: 0, reaperturas: 0, produccionNeta: 0 };
    if (r.cierre_final) statsTecnico[n].mufas++;
    statsTecnico[n].hilos += (r.cantidad_hilos || 0);
    if (r.reapertura_detectada) statsTecnico[n].reaperturas++;
    statsTecnico[n].produccionNeta += (r.produccion_neta || 0);
  });
  const ranking = Object.values(statsTecnico).sort((a, b) => b.produccionNeta - a.produccionNeta);

  // Datos diarios (para gráficos de mufas/día e hilos/día)
  const startObj = parseISO(startDate);
  const diffDays = Math.min(30, Math.floor((parseISO(endDate) - startObj) / (1000 * 60 * 60 * 24)));
  const datosPorDia = [];
  for (let i = 0; i <= diffDays; i++) {
    const dStr = format(subDays(parseISO(endDate), diffDays - i), "yyyy-MM-dd");
    const m = filtrados.filter(r => r.fecha === dStr);
    datosPorDia.push({
      fecha: dStr.slice(-5),
      hilos: m.reduce((s, r) => s + (r.cantidad_hilos || 0), 0),
      mufas: m.filter(r => r.cierre_final).length,
      reaperturas: m.filter(r => r.reapertura_detectada).length,
      produccion: m.reduce((s, r) => s + (r.produccion_neta || 0), 0),
    });
  }

  // Reaperturas por Mes (últimos 6 meses)
  const reaperturasPorMes = {};
  reportes.forEach(r => {
    if (!r.fecha) return;
    const mes = r.fecha.slice(0, 7); // "2024-03"
    if (!reaperturasPorMes[mes]) reaperturasPorMes[mes] = { mes: mes.slice(5) + "/" + mes.slice(2, 4), reaperturas: 0, total: 0 };
    reaperturasPorMes[mes].total++;
    if (r.reapertura_detectada) reaperturasPorMes[mes].reaperturas++;
  });
  const dataMeses = Object.values(reaperturasPorMes).sort((a, b) => a.mes.localeCompare(b.mes)).slice(-6);

  // Comparativa histórica por técnico (barras apiladas)
  const tecnicosUnicos = [...new Set(filtrados.map(r => r.fusionador_nombre).filter(Boolean))];
  const comparativaData = datosPorDia.slice(-14).map(d => {
    const row = { fecha: d.fecha };
    tecnicosUnicos.forEach(t => {
      const regs = filtrados.filter(r => r.fecha === `${startDate.slice(0, 5)}${d.fecha}` || r.fecha.endsWith(d.fecha.replace("/", "-")));
      row[t] = regs.filter(r => r.fusionador_nombre === t).reduce((s, r) => s + (r.produccion_neta || 0), 0);
    });
    return row;
  });

  if (loading) return <div className="flex justify-center p-20"><div className="animate-spin w-8 h-8 border-b-2 border-orange-600 rounded-full" /></div>;

  return (
    <div className="space-y-6">
      {/* Header Filtros */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-orange-600" />
          <h2 className="text-xl font-bold text-gray-800">Analítica de Fusión</h2>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-gray-50 focus:ring-2 focus:ring-orange-500" />
          <span className="text-gray-400">a</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-gray-50 focus:ring-2 focus:ring-orange-500" />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border shadow-sm">
          <p className="text-xs text-gray-500 uppercase font-semibold mb-2 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-green-500" /> Producción Neta</p>
          <p className="text-3xl font-black text-gray-800">{produccionNeta}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border shadow-sm">
          <p className="text-xs text-gray-500 uppercase font-semibold mb-2 flex items-center gap-2"><Scissors className="w-4 h-4 text-blue-500" /> Total Hilos</p>
          <p className="text-3xl font-black text-gray-800">{totalHilos}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border shadow-sm">
          <p className="text-xs text-gray-500 uppercase font-semibold mb-2 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-purple-500" /> Mufas Cerradas</p>
          <p className="text-3xl font-black text-gray-800">{mufasCerradas}</p>
        </div>
        <div className="bg-red-50 p-5 rounded-2xl border border-red-100 shadow-sm">
          <p className="text-xs text-red-600 uppercase font-bold mb-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Reaperturas</p>
          <p className="text-3xl font-black text-red-700">{reaperturas}</p>
        </div>
      </div>

      {/* FILA 1: Mufas por Día + Hilos por Día */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border p-5 h-[280px] flex flex-col">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-purple-600" /> Mufas Cerradas por Día</h3>
          <div className="flex-1 min-h-0">
            <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
              <RechartsPrimitive.BarChart data={datosPorDia} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <RechartsPrimitive.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <RechartsPrimitive.XAxis dataKey="fecha" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.Bar dataKey="mufas" name="Mufas Cerradas" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </RechartsPrimitive.BarChart>
            </RechartsPrimitive.ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-5 h-[280px] flex flex-col">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2 text-sm"><Scissors className="w-4 h-4 text-orange-600" /> Hilos Empalmados por Día</h3>
          <div className="flex-1 min-h-0">
            <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
              <RechartsPrimitive.AreaChart data={datosPorDia} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="hilosGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <RechartsPrimitive.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <RechartsPrimitive.XAxis dataKey="fecha" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.Area type="monotone" dataKey="hilos" name="Hilos" stroke="#f97316" strokeWidth={2} fill="url(#hilosGrad)" dot={{ r: 3, fill: "#f97316" }} />
              </RechartsPrimitive.AreaChart>
            </RechartsPrimitive.ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* FILA 2: Ranking + Reaperturas por Mes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border flex flex-col h-[380px]">
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Trophy className="w-5 h-5 text-yellow-500" /> Ranking Fusionadores</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {ranking.length === 0 ? <p className="text-center text-gray-400 py-10 text-sm">Sin datos</p> : ranking.map((t, idx) => (
              <div key={t.nombre} className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border">
                <div className={`w-7 h-7 flex items-center justify-center font-bold text-xs rounded-full ${idx === 0 ? "bg-yellow-100 text-yellow-700" : idx === 1 ? "bg-gray-200 text-gray-700" : idx === 2 ? "bg-orange-200 text-orange-800" : "bg-blue-50 text-blue-600"}`}>{idx + 1}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-800 text-sm truncate">{t.nombre}</p>
                  <p className="text-[10px] text-gray-500">Mufas: {t.mufas} | Hilos: {t.hilos} | Reap: {t.reaperturas}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-orange-600 text-sm">{t.produccionNeta}</p>
                  <p className="text-[10px] text-gray-400">Prod. Neta</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border p-5 h-[380px] flex flex-col">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2 text-sm"><AlertTriangle className="w-4 h-4 text-red-500" /> Reaperturas por Mes (Histórico)</h3>
          <div className="flex-1 min-h-0">
            <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
              <RechartsPrimitive.ComposedChart data={dataMeses} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <RechartsPrimitive.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <RechartsPrimitive.XAxis dataKey="mes" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.YAxis yAxisId="left" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <RechartsPrimitive.Bar yAxisId="left" dataKey="total" name="Total Registros" fill="#e5e7eb" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <RechartsPrimitive.Bar yAxisId="left" dataKey="reaperturas" name="Reaperturas" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <RechartsPrimitive.Line yAxisId="right" type="monotone" dataKey="reaperturas" name="Tendencia" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
              </RechartsPrimitive.ComposedChart>
            </RechartsPrimitive.ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* FILA 3: Comparativa Histórica (Producción por Técnico) */}
      <div className="bg-white rounded-2xl shadow-sm border p-5 h-[300px] flex flex-col">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2 text-sm"><GitCompare className="w-4 h-4 text-blue-600" /> Comparativa Histórica — Producción Neta por Técnico</h3>
        <div className="flex-1 min-h-0">
          <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
            <RechartsPrimitive.BarChart data={datosPorDia} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <RechartsPrimitive.CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <RechartsPrimitive.XAxis dataKey="fecha" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <RechartsPrimitive.YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <RechartsPrimitive.Legend wrapperStyle={{ fontSize: 11 }} />
              {/* Barras apiladas por técnico */}
              {ranking.slice(0, 5).map((t, i) => (
                <RechartsPrimitive.Bar
                  key={t.nombre}
                  dataKey={(d) => {
                    const regs = filtrados.filter(r => {
                      const dFecha = r.fecha ? r.fecha.slice(-5).replace("-", "/") : "";
                      return dFecha === d.fecha && r.fusionador_nombre === t.nombre;
                    });
                    return regs.reduce((s, r) => s + (r.produccion_neta || 0), 0);
                  }}
                  name={t.nombre}
                  stackId="a"
                  fill={COLORS[i % COLORS.length]}
                  radius={i === ranking.slice(0, 5).length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                  maxBarSize={40}
                />
              ))}
            </RechartsPrimitive.BarChart>
          </RechartsPrimitive.ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}