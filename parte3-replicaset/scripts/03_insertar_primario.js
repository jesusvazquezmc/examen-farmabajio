// Parte III - 2: guardar recetas en el PRIMARIO
db = db.getSiblingDB("farmabajio");
print("Conectado al primario: " + db.hello().primary);
const recetas = [];
for (let i = 1; i <= 5; i++) {
  recetas.push({
    folio: "RS-" + String(i).padStart(4, "0"),
    fecha: new Date(),
    paciente: { id: "PAC-0000" + i, nombre: "Paciente réplica " + i },
    medico: { id: "MED-001", nombre: "Dr. Carlos Ruiz" },
    sucursal: ["AGS", "ZAC", "JAL"][i % 3],
    medicamentos: [{ nombre: "Paracetamol 500 mg", dosis: "1 tableta", frecuencia: "cada 8 h", dias: 3 }]
  });
}
const r = db.recetas.insertMany(recetas, { writeConcern: { w: "majority" } });
print("Recetas insertadas en el primario: " + Object.keys(r.insertedIds).length);
print("Total en el primario: " + db.recetas.countDocuments());
