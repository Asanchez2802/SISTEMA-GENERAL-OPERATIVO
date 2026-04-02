import { useState, useEffect } from "react";
import { GrupoTendido } from "@/entities/GrupoTendido";
import { Users, Plus, Edit2, Trash2, Save, X, UserPlus, CheckCircle } from "lucide-react";

export default function GruposTendido() {
  const [grupos, setGrupos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingGrupo, setEditingGrupo] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ nombre: "", descripcion: "", activo: true, integrantes: [] });
  const [nuevoIntegrante, setNuevoIntegrante] = useState("");

  useEffect(() => { loadGrupos(); }, []);

  const loadGrupos = async () => {
    setLoading(true);
    const data = await GrupoTendido.list("nombre", 50);
    setGrupos(data);
    setLoading(false);
  };

  const openCreate = () => {
    setEditingGrupo(null);
    setForm({ nombre: "", descripcion: "", activo: true, integrantes: [] });
    setShowForm(true);
  };

  const openEdit = (g) => {
    setEditingGrupo(g);
    setForm({ nombre: g.nombre, descripcion: g.descripcion || "", activo: g.activo !== false, integrantes: [...(g.integrantes || [])] });
    setShowForm(true);
  };

  const addIntegrante = () => {
    const nombre = nuevoIntegrante.trim();
    if (!nombre || form.integrantes.includes(nombre)) return;
    setForm(f => ({ ...f, integrantes: [...f.integrantes, nombre] }));
    setNuevoIntegrante("");
  };

  const removeIntegrante = (idx) => {
    setForm(f => ({ ...f, integrantes: f.integrantes.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.integrantes.length === 0) { alert("Agrega al menos un integrante"); return; }
    setSaving(true);
    try {
      if (editingGrupo) {
        await GrupoTendido.update(editingGrupo.id, form);
        setGrupos(grupos.map(g => g.id === editingGrupo.id ? { ...g, ...form } : g));
      } else {
        const nuevo = await GrupoTendido.create(form);
        setGrupos([...grupos, nuevo]);
      }
      setShowForm(false);
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("¿Eliminar este grupo?")) return;
    await GrupoTendido.delete(id);
    setGrupos(grupos.filter(g => g.id !== id));
  };

  const toggleActivo = async (g) => {
    await GrupoTendido.update(g.id, { activo: !g.activo });
    setGrupos(grupos.map(x => x.id === g.id ? { ...x, activo: !x.activo } : x));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-xl shadow-sm border p-5 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Users className="w-6 h-6 text-blue-600" /> Grupos de Tendido</h2>
          <p className="text-sm text-gray-500 mt-1">Gestiona los grupos y sus integrantes. El metraje se divide automáticamente.</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow transition">
          <Plus className="w-4 h-4" /> Nuevo Grupo
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-b-2 border-blue-600 rounded-full" /></div>
      ) : grupos.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center text-gray-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No hay grupos creados. Crea el primero.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grupos.map(g => (
            <div key={g.id} className={`bg-white rounded-xl border shadow-sm p-5 transition-all ${!g.activo ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-bold text-gray-800 text-lg">{g.nombre}</h3>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${g.activo !== false ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {g.activo !== false ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                  {g.descripcion && <p className="text-sm text-gray-500 mb-3">{g.descripcion}</p>}
                  <div className="flex flex-wrap gap-2">
                    {(g.integrantes || []).map((nombre, i) => (
                      <span key={i} className="bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                        👤 {nombre}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{(g.integrantes || []).length} integrante(s) — Metraje se divide en partes iguales</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => toggleActivo(g)} className={`p-2 rounded-lg border text-xs font-bold transition ${g.activo !== false ? "text-orange-600 hover:bg-orange-50 border-orange-200" : "text-green-600 hover:bg-green-50 border-green-200"}`} title={g.activo !== false ? "Desactivar" : "Activar"}>
                    <CheckCircle className="w-4 h-4" />
                  </button>
                  <button onClick={() => openEdit(g)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg border border-blue-200 transition" title="Editar">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(g.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg border border-red-200 transition" title="Eliminar">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b bg-gray-50 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                {editingGrupo ? <><Edit2 className="w-4 h-4 text-blue-600" /> Editar Grupo</> : <><Plus className="w-4 h-4 text-green-600" /> Nuevo Grupo</>}
              </h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nombre del Grupo *</label>
                <input required type="text" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Grupo Alpha" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Descripción (opcional)</label>
                <input type="text" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} placeholder="Descripción del grupo" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2 flex items-center gap-1"><UserPlus className="w-3 h-3" /> Integrantes *</label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={nuevoIntegrante}
                    onChange={e => setNuevoIntegrante(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addIntegrante())}
                    placeholder="Nombre del integrante"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                  <button type="button" onClick={addIntegrante} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-bold">+</button>
                </div>
                <div className="flex flex-wrap gap-2 min-h-[36px] bg-gray-50 p-2 rounded-lg border border-gray-200">
                  {form.integrantes.length === 0 && <span className="text-xs text-gray-400 italic">Sin integrantes aún</span>}
                  {form.integrantes.map((nombre, i) => (
                    <span key={i} className="bg-white border border-blue-200 text-blue-800 text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1">
                      {nombre}
                      <button type="button" onClick={() => removeIntegrante(i)} className="text-red-400 hover:text-red-600 ml-0.5"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow disabled:opacity-50">
                  {saving ? "Guardando..." : editingGrupo ? "Actualizar" : "Crear Grupo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}