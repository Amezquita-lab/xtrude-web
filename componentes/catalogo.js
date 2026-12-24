// CATÁLOGO DE COMPONENTES
// precio: pesos por pieza. null = "Precio por confirmar".
// promos: [piezas, precio]. Se aplican solas al juntar esa cantidad dentro del grupo.
// items: un nombre, o { nombre, precio } si esa pieza cuesta distinto.
// agotados: copia aquí el nombre tal como está en items para marcarlo como agotado.
const CATALOGO = [
    {
        id: "resistencias", nombre: "Resistencias",
        grupos: [
            { nombre: "Ohms (Ω)", producto: "Resistencia", precio: 0.5, promo: "resistencias", promos: [[10, 4.5], [20, 8], [30, 12], [40, 15]], plegado: "1 a 910 Ω",
              items: ["1 Ω", "1.3 Ω", "1.5 Ω", "2 Ω", "2.4 Ω", "3 Ω", "3.3 Ω", "3.6 Ω", "3.9 Ω", "4.3 Ω", "4.7 Ω", "5.1 Ω", "5.6 Ω", "6.2 Ω", "6.8 Ω", "7.5 Ω", "8.2 Ω", "9.1 Ω", "10 Ω", "11 Ω", "12 Ω", "15 Ω", "18 Ω", "20 Ω", "22 Ω", "24 Ω", "27 Ω", "30 Ω", "33 Ω", "36 Ω", "39 Ω", "43 Ω", "47 Ω", "51 Ω", "56 Ω", "62 Ω", "68 Ω", "75 Ω", "82 Ω", "91 Ω", "100 Ω", "110 Ω", "120 Ω", "130 Ω", "150 Ω", "160 Ω", "180 Ω", "200 Ω", "220 Ω", "240 Ω", "270 Ω", "300 Ω", "330 Ω", "360 Ω", "390 Ω", "430 Ω", "470 Ω", "510 Ω", "560 Ω", "620 Ω", "680 Ω", "750 Ω", "820 Ω", "910 Ω"],
              agotados: [] },
            { nombre: "Kilo-ohms (kΩ)", producto: "Resistencia", precio: 0.5, promo: "resistencias", promos: [[10, 4.5], [20, 8], [30, 12], [40, 15]], plegado: "1 a 910 kΩ",
              items: ["1 kΩ", "1.1 kΩ", "1.2 kΩ", "1.3 kΩ", "1.5 kΩ", "1.6 kΩ", "1.8 kΩ", "2 kΩ", "2.2 kΩ", "2.4 kΩ", "2.7 kΩ", "3 kΩ", "3.3 kΩ", "3.6 kΩ", "3.9 kΩ", "4.3 kΩ", "4.7 kΩ", "5.1 kΩ", "5.6 kΩ", "6.2 kΩ", "6.8 kΩ", "7.5 kΩ", "8.2 kΩ", "9.1 kΩ", "10 kΩ", "11 kΩ", "12 kΩ", "13 kΩ", "15 kΩ", "16 kΩ", "18 kΩ", "20 kΩ", "22 kΩ", "24 kΩ", "27 kΩ", "30 kΩ", "33 kΩ", "36 kΩ", "39 kΩ", "43 kΩ", "47 kΩ", "51 kΩ", "56 kΩ", "62 kΩ", "68 kΩ", "75 kΩ", "82 kΩ", "91 kΩ", "100 kΩ", "110 kΩ", "120 kΩ", "130 kΩ", "150 kΩ", "160 kΩ", "180 kΩ", "200 kΩ", "220 kΩ", "240 kΩ", "270 kΩ", "300 kΩ", "330 kΩ", "360 kΩ", "390 kΩ", "430 kΩ", "470 kΩ", "510 kΩ", "560 kΩ", "620 kΩ", "680 kΩ", "750 kΩ", "820 kΩ", "910 kΩ"],
              agotados: [] },
            { nombre: "Mega-ohms (MΩ)", producto: "Resistencia", precio: 0.5, promo: "resistencias", promos: [[10, 4.5], [20, 8], [30, 12], [40, 15]], plegado: "1 a 10 MΩ",
              items: ["1 MΩ", "1.2 MΩ", "1.5 MΩ", "1.8 MΩ", "2 MΩ", "2.2 MΩ", "2.4 MΩ", "2.7 MΩ", "3 MΩ", "3.3 MΩ", "3.6 MΩ", "3.9 MΩ", "4.3 MΩ", "4.7 MΩ", "5.1 MΩ", "5.6 MΩ", "6.2 MΩ", "6.8 MΩ", "8.2 MΩ", "10 MΩ"],
              agotados: [] },
        ]
    },
    {
        id: "capacitores", nombre: "Capacitores",
        grupos: [
            { nombre: "Electrolíticos", producto: "Capacitor electrolítico", precio: 2,
              items: ["0.1 µF 50 V", "0.22 µF 50 V", "0.47 µF 50 V", "1 µF 50 V", "2.2 µF 50 V", "3.3 µF 50 V", "4.7 µF 50 V", "10 µF 25 V", "10 µF 50 V", "22 µF 25 V", "22 µF 16 V", "33 µF 16 V", "47 µF 50 V", "47 µF 25 V", "47 µF 10 V", "100 µF 25 V", "100 µF 16 V", "220 µF 25 V", "220 µF 10 V", "330 µF 10 V", "470 µF 16 V", "470 µF 10 V", "680 µF 16 V", "1000 µF 16 V"],
              agotados: [] },
            { nombre: "Cerámicos", producto: "Capacitor cerámico", precio: 2, promos: [[5, 9], [10, 18], [15, 26], [20, 35]],
              items: ["0.1 µF", "0.15 µF", "0.22 µF", "0.33 µF", "0.47 µF", "0.68 µF", "1 µF", "2.2 µF", "4.7 µF", "10 µF"],
              agotados: [] },
        ]
    },
    {
        id: "transistores", nombre: "Transistores",
        grupos: [
            { nombre: "NPN", producto: "Transistor NPN", precio: null,
              items: ["S9013", "S9014", "S8050", "2N2222", "2N3904", "C1815", "C945", "2N5551", "BC337", "BC517", "BC547", "BC548", "BC549", "BC550"],
              agotados: [] },
            { nombre: "PNP", producto: "Transistor PNP", precio: null,
              items: ["S9012", "S9015", "S8550", "2N3906", "A1015", "2N5401", "BC327", "BC556", "BC557", "BC558"],
              agotados: [] },
            { nombre: "MOSFET canal N", producto: "MOSFET", precio: 12,
              items: ["IRFZ44N"],
              agotados: [] },
        ]
    },
    {
        id: "diodos", nombre: "Diodos y LEDs",
        grupos: [
            { nombre: "Rectificadores", producto: "Diodo", precio: 1.5,
              items: ["1N4001", "1N4002", "1N4003", "1N4004", "1N4005", "1N4006", "1N4007"],
              agotados: [] },
            { nombre: "Schottky", producto: "Diodo Schottky", precio: 1.5,
              items: ["1N5817", "1N5818", "1N5819"],
              agotados: [] },
            { nombre: "LEDs de 5 mm", producto: "LED 5 mm", precio: 1.5,
              items: ["Blanco", "Amarillo", "Azul", "Verde", "Rojo"],
              agotados: [] },
            { nombre: "Paquetes de LEDs surtidos", producto: "LEDs 5 mm,", precio: null,
              items: [{ nombre: "paquete de 10 (2 de cada color)", precio: 12 }, { nombre: "paquete de 50 (10 de cada color)", precio: 35 }, { nombre: "paquete de 100 (20 de cada color)", precio: 65 }],
              agotados: [] },
        ]
    },
    {
        id: "integrados", nombre: "Circuitos integrados",
        grupos: [
            { nombre: "Compuertas lógicas", producto: "Compuerta", precio: 10,
              items: ["7400 · NAND", "7402 · NOR", "7404 · NOT (inversor)", "7408 · AND", "7414 · NOT Schmitt trigger", "7423 · NOR de 4 entradas", "7474 · flip-flop D", "7486 · XOR", "74125 · buffer de 3 estados", "74132 · NAND Schmitt trigger"],
              agotados: [] },
            { nombre: "Amplificadores operacionales, opam", producto: "Amplificador operacional", precio: null,
              items: [{ nombre: "TL084CN", precio: 14 }, { nombre: "LM358", precio: 12 }, { nombre: "LM358P", precio: 12 }, { nombre: "LM358N", precio: 12 }],
              agotados: [] },
        ]
    },
    {
        id: "cables", nombre: "Protoboards y cables",
        grupos: [
            { nombre: "Protoboard", producto: "Protoboard", precio: 48, promos: [[2, 90]],
              items: ["830 puntos"],
              agotados: [] },
            { nombre: "Protoboard con cables", producto: "Protoboard 830 puntos", precio: 55,
              items: ["+ 15 cables puente"],
              agotados: [] },
            { nombre: "Cables Dupont de 10 cm", producto: "Cable Dupont 10 cm", precio: 1, promos: [[40, 25], [60, 37]],
              items: ["Macho-macho", "Hembra-macho", "Hembra-hembra"],
              agotados: [] },
            { nombre: "Cables Dupont de 20 cm", producto: "Cable Dupont 20 cm", precio: 1.5, promos: [[40, 32]],
              items: ["Macho-macho", "Hembra-macho", "Hembra-hembra"],
              agotados: ["Macho-macho", "Hembra-macho"] },
            { nombre: "Cables Dupont de 30 cm", producto: "Cable Dupont 30 cm", precio: 2, promos: [[40, 37]],
              items: ["Macho-macho", "Hembra-macho", "Hembra-hembra"],
              agotados: ["Macho-macho", "Hembra-macho"] },
            { nombre: "Cables puente para protoboard", producto: "Cables puente,", precio: null,
              items: [{ nombre: "pieza suelta", precio: 1 }, { nombre: "paquete de 140 (14 tipos)", precio: 60 }, { nombre: "paquete de 280 (14 tipos)", precio: 110 }],
              agotados: [] },
        ]
    },
    {
        id: "sensores", nombre: "Sensores",
        grupos: [
            { nombre: "Temperatura", producto: "Sensor", precio: null,
              items: ["LM35DZ"],
              agotados: [] },
        ]
    }
];
