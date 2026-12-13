// Parte II - 1 y 2: catálogos (sucursales, médicos, pacientes) y colección recetas con validación
db = db.getSiblingDB("farmabajio");
db.dropDatabase();

const nombres = ["María","José","Ana","Luis","Sofía","Carlos","Fernanda","Jorge","Daniela","Miguel","Lucía","Pedro","Valeria","Juan","Andrea"];
const apellidos = ["López","García","Martínez","Hernández","Pérez","Ramírez","Torres","Flores","Gómez","Díaz","Ruiz","Vázquez"];
const azar = a => a[Math.floor(Math.random() * a.length)];

db.sucursales.insertMany([
  { _id: "AGS", nombre: "FarmaBajío Aguascalientes" },
  { _id: "ZAC", nombre: "FarmaBajío Zacatecas" },
  { _id: "JAL", nombre: "FarmaBajío Jalisco" }
]);

const especialidades = ["Medicina general","Pediatría","Cardiología","Dermatología","Ginecología"];
const medicos = [];
for (let i = 1; i <= 30; i++) {
  medicos.push({ _id: "MED-" + String(i).padStart(3, "0"),
    nombre: "Dr(a). " + azar(nombres) + " " + azar(apellidos),
    cedula: String(10000000 + i), especialidad: azar(especialidades) });
}
db.medicos.insertMany(medicos);

const pacientes = [];
for (let i = 1; i <= 2000; i++) {
  pacientes.push({ _id: "PAC-" + String(i).padStart(5, "0"),
    nombre: azar(nombres) + " " + azar(apellidos) + " " + azar(apellidos),
    telefono: "449" + String(1000000 + i), alergias: [] });
}
db.pacientes.insertMany(pacientes);

db.createCollection("recetas", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["folio", "fecha", "paciente", "medico", "sucursal", "medicamentos"],
    properties: {
      folio: { bsonType: "string" },
      fecha: { bsonType: "date" },
      paciente: { bsonType: "object", required: ["id", "nombre"],
        properties: { id: { bsonType: "string" }, nombre: { bsonType: "string" } } },
      medico: { bsonType: "object", required: ["id", "nombre"],
        properties: { id: { bsonType: "string" }, nombre: { bsonType: "string" } } },
      sucursal: { enum: ["AGS", "ZAC", "JAL"] },
      medicamentos: { bsonType: "array", minItems: 1,
        items: { bsonType: "object", required: ["nombre", "dosis"],
          properties: { nombre: { bsonType: "string" }, dosis: { bsonType: "string" },
                        frecuencia: { bsonType: "string" }, dias: { bsonType: "number" } } } }
    }
  }},
  validationLevel: "strict",
  validationAction: "error"
});
db.recetas.createIndex({ folio: 1 }, { unique: true });

print("Colecciones creadas: " + db.getCollectionNames().join(", "));
print("Sucursales: " + db.sucursales.countDocuments() + " | Médicos: " + db.medicos.countDocuments() + " | Pacientes: " + db.pacientes.countDocuments());
print("Validador de recetas:");
printjson(db.getCollectionInfos({ name: "recetas" })[0].options.validator.$jsonSchema.required);
