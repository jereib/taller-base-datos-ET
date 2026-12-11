// ============================================================================
// SELECCIÓN DE BASE DE DATOS Y LIMPIEZA PREVIA
// ============================================================================
use("chileremates_nosql");

// Limpia registros de prueba previos para poder re-ejecutar el playground sin duplicados
db.especificaciones_producto.deleteMany({
  id_producto: { $in: [101, 102, 103, 104, 999] }
});

// ============================================================================
// CREATE (Inserción de documentos con subdocumentos y arreglos)
// ============================================================================
db.especificaciones_producto.insertMany([
  {
    id_producto: 101,
    categoria: "Tecnología y Computación",
    especificaciones: {
      marca: "ASUS",
      pulgadas: 24,
      tipo_panel: "IPS",
      tasa_refresco_hz: 144,
      tiempo_respuesta_ms: 1,
      resolucion: "1920x1080"
    },
    estado_detalle: {
      caja_original: true,
      garantia_meses: 3,
      pixeles_quemados: false
    },
    accesorios_incluidos: ["Cable DisplayPort", "Cable de poder", "Base ajustable"],
    etiquetas: ["monitor", "gamer", "144hz", "ips", "asus"]
  },
  {
    id_producto: 102,
    categoria: "Videojuegos y Consolas",
    especificaciones: {
      marca: "Sony",
      modelo: "PlayStation 4 Slim",
      almacenamiento_gb: 1000,
      region: "NTSC",
      incluye_juegos_fisicos: false
    },
    estado_detalle: {
      caja_original: false,
      sellos_garantia_intactos: true,
      observaciones: "Leves rayas superficiales en carcasa"
    },
    accesorios_incluidos: ["1 Control DualShock 4", "Cable HDMI", "Cable USB carga"],
    etiquetas: ["ps4", "playstation", "consola", "1tb", "sony"]
  },
  {
    id_producto: 103,
    categoria: "Coleccionables y Juguetes",
    especificaciones: {
      marca: "LEGO",
      linea: "Star Wars",
      codigo_set: "75257",
      cantidad_piezas: 1351,
      cantidad_minifiguras: 7,
      edicion_retirada: false
    },
    estado_detalle: {
      caja_original: true,
      sellado_fabrica: true
    },
    accesorios_incluidos: ["Manual de instrucciones impreso", "Hoja de stickers intacta"],
    etiquetas: ["lego", "star wars", "halcon milenario", "coleccionable", "sellado"]
  },
  {
    id_producto: 104,
    categoria: "Tecnología y Computación",
    especificaciones: {
      marca: "Lenovo",
      linea: "Legion 5",
      procesador: "AMD Ryzen 7 5800H",
      tarjeta_grafica: "NVIDIA RTX 3060 6GB",
      ram_gb: 16,
      almacenamiento_ssd_gb: 512,
      tasa_refresco_hz: 165
    },
    estado_detalle: {
      caja_original: true,
      ciclos_bateria: 12
    },
    accesorios_incluidos: ["Cargador original 300W", "Mochila Lenovo"],
    etiquetas: ["notebook", "gamer", "lenovo", "rtx 3060", "ryzen 7"]
  }
]);

// Inserción individual de un borrador de prueba (para luego probar Delete)
db.especificaciones_producto.insertOne({
  id_producto: 999,
  categoria: "Tecnología y Computación",
  especificaciones: { marca: "Logitech", modelo: "G502 Hero", dpi_max: 25600 },
  estado_detalle: { caja_original: true, sellado_fabrica: false },
  accesorios_incluidos: ["Pesas ajustables"],
  etiquetas: ["mouse", "gamer", "borrador"]
});

// ============================================================================
// READ (Consultas sobre subdocumentos y arreglos)
// ============================================================================
// Consultar todos los documentos
db.especificaciones_producto.find();

// Filtrar dentro de un SUBDOCUMENTO (Notación de punto):
// Buscar productos con tasa de refresco mayor o igual a 144Hz
db.especificaciones_producto.find(
  { "especificaciones.tasa_refresco_hz": { $gte: 144 } },
  {
    _id: 0,
    id_producto: 1,
    "especificaciones.marca": 1,
    "especificaciones.tasa_refresco_hz": 1
  }
);

// Filtrar dentro de un ARREGLO:
// Buscar todos los productos que contengan la etiqueta "gamer"
db.especificaciones_producto.find(
  { etiquetas: "gamer" },
  { _id: 0, id_producto: 1, categoria: 1, etiquetas: 1 }
);

// ============================================================================
// UPDATE (Actualización dinámica de subdocumentos y arreglos)
// ============================================================================
// Agregar un nuevo atributo técnico al Notebook (104) sobre la marcha ($set)
db.especificaciones_producto.updateOne(
  { id_producto: 104 },
  {
    $set: {
      "especificaciones.peso_kg": 2.4,
      "estado_detalle.cargador_original": true
    }
  }
);

// Agregar un nuevo accesorio y una etiqueta a la PS4 (102) usando $push
db.especificaciones_producto.updateOne(
  { id_producto: 102 },
  {
    $push: {
      accesorios_incluidos: "Juego físico God of War",
      etiquetas: "oferta"
    }
  }
);

// ============================================================================
// DELETE (Eliminación de elementos en arreglos y documentos borrador)
// ============================================================================
// Eliminar una etiqueta específica del arreglo de la PS4 usando $pull
db.especificaciones_producto.updateOne(
  { id_producto: 102 },
  { $pull: { etiquetas: "oferta" } }
);

// Eliminar el documento borrador de prueba (id_producto: 999)
db.especificaciones_producto.deleteOne({ id_producto: 999 });

// Verificación final del estado de la colección
db.especificaciones_producto.find({}, { _id: 0, id_producto: 1, categoria: 1, etiquetas: 1 });