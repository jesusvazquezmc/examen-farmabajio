// Parte II - 2: demostrar que MongoDB rechaza recetas incompletas
db = db.getSiblingDB("farmabajio");
db.recetas.deleteMany({ folio: /^R-PRUEBA/ });

const base = () => ({
  folio: "R-PRUEBA", fecha: new Date(),
  paciente: { id: "PAC-00001", nombre: "María López" },
  medico: { id: "MED-001", nombre: "Dr. Carlos Ruiz" },
  sucursal: "AGS",
  medicamentos: [{ nombre: "Amoxicilina 500 mg", dosis: "1 cápsula", frecuencia: "cada 8 h", dias: 7 }]
});

function intentar(desc, doc) {
  try {
    db.recetas.insertOne(doc);
    print("OK    -> " + desc + ": se guardó");
  } catch (e) {
    print("ERROR -> " + desc + ": RECHAZADA (" + e.message + ")");
    if (e.errInfo) printjson(e.errInfo.details.schemaRulesNotSatisfied);
  }
  print("--------------------------------------------");
}

const r1 = base(); r1.folio = "R-PRUEBA-1";
intentar("Receta completa", r1);

const r2 = base(); r2.folio = "R-PRUEBA-2"; delete r2.paciente;
intentar("Receta SIN paciente", r2);

const r3 = base(); r3.folio = "R-PRUEBA-3"; r3.medicamentos = [];
intentar("Receta SIN medicamentos (arreglo vacío)", r3);

const r4 = base(); r4.folio = "R-PRUEBA-4"; delete r4.medicamentos;
intentar("Receta SIN campo medicamentos", r4);

print("Recetas guardadas en total: " + db.recetas.countDocuments());
