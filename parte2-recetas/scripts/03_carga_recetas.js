// Parte II - 3: generar y cargar 10,000 recetas de prueba
db = db.getSiblingDB("farmabajio");
db.recetas.deleteMany({ folio: /^R-0/ });

const pacientes = db.pacientes.find({}, { nombre: 1 }).toArray();
const medicos = db.medicos.find({}, { nombre: 1 }).toArray();
const sucursales = ["AGS", "ZAC", "JAL"];
const catalogo = [
  { nombre: "Paracetamol 500 mg", dosis: "1 tableta", frecuencia: "cada 8 h" },
  { nombre: "Ibuprofeno 400 mg", dosis: "1 tableta", frecuencia: "cada 8 h" },
  { nombre: "Amoxicilina 500 mg", dosis: "1 cápsula", frecuencia: "cada 8 h" },
  { nombre: "Omeprazol 20 mg", dosis: "1 cápsula", frecuencia: "cada 24 h" },
  { nombre: "Loratadina 10 mg", dosis: "1 tableta", frecuencia: "cada 24 h" },
  { nombre: "Metformina 850 mg", dosis: "1 tableta", frecuencia: "cada 12 h" },
  { nombre: "Losartán 50 mg", dosis: "1 tableta", frecuencia: "cada 24 h" },
  { nombre: "Salbutamol inhalador", dosis: "2 disparos", frecuencia: "cada 6 h" },
  { nombre: "Naproxeno 250 mg", dosis: "1 tableta", frecuencia: "cada 12 h" },
  { nombre: "Ambroxol jarabe", dosis: "5 ml", frecuencia: "cada 8 h" },
  { nombre: "Ciprofloxacino 500 mg", dosis: "1 tableta", frecuencia: "cada 12 h" },
  { nombre: "Clonixinato 250 mg", dosis: "1 tableta", frecuencia: "cada 8 h" }
];
const azar = a => a[Math.floor(Math.random() * a.length)];

const TOTAL = 10000, LOTE = 1000;
let lote = [];
const inicio = Date.now();
for (let i = 1; i <= TOTAL; i++) {
  const p = azar(pacientes), m = azar(medicos);
  const n = 1 + Math.floor(Math.random() * 4);
  const usados = new Set(), meds = [];
  while (meds.length < n) {
    const med = azar(catalogo);
    if (usados.has(med.nombre)) continue;
    usados.add(med.nombre);
    meds.push({ ...med, dias: 3 + Math.floor(Math.random() * 12) });
  }
  lote.push({
    folio: "R-" + String(i).padStart(6, "0"),
    fecha: new Date(Date.UTC(2026, 0, 1) + Math.floor(Math.random() * 345 * 86400000)),
    paciente: { id: p._id, nombre: p.nombre },
    medico: { id: m._id, nombre: m.nombre },
    sucursal: azar(sucursales),
    medicamentos: meds
  });
  if (lote.length === LOTE) {
    db.recetas.insertMany(lote);
    lote = [];
    print("Insertadas: " + i);
  }
}
print("Total de recetas: " + db.recetas.countDocuments() + " (carga en " + (Date.now() - inicio) + " ms)");
print("Ejemplo de receta generada:");
printjson(db.recetas.findOne({ folio: "R-000001" }));
