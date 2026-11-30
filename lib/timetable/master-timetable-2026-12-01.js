/** Master timetable effective 1 December 2026, Department AS & H, SEM-I.
 * Source: public/timetable/sources/master-2026-12-01.pdf. Text and merged
 * periods were extracted by PDF position; malformed source cells are flagged
 * for verification. raw_cells preserves the extracted lines per event, with
 * null denoting a continuation of a merged period.
 */
export const MASTER_TIMETABLE_2026_12_01 = {
  "period_columns": [
    "09:00-10:00",
    "10:00-11:00",
    "11:10-12:10",
    "12:10-13:10",
    "13:10-14:10",
    "14:10-15:10",
    "15:10-16:10",
    "16:10-17:10",
    "17:10-18:10"
  ],
  "days": {
    "Monday": {
      "A": {
        "branch": "Mech",
        "raw_cells": [
          "EG-1/ENG-2/FES-3 | [AVS/SPG/PPM] | [9407DH/6504L/9511L]",
          null,
          "LAUC | [RGT] | [6409CR]",
          "Lunch",
          "ECH | [PPJ] | [6401CR]",
          "COI | [VAG] | [6401CR]",
          "FES # | [PPM]",
          "ECH # | [PPJ]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EG-1/ENG-2/FES-3",
              "[AVS/SPG/PPM]",
              "[9407DH/6504L/9511L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[RGT]",
              "[6409CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "ECH",
              "[PPJ]",
              "[6401CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[VAG]",
              "[6401CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "FES #",
              "[PPM]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "ECH #",
              "[PPJ]"
            ],
            false
          ]
        ]
      },
      "B": {
        "branch": "Mech",
        "raw_cells": [
          "BME # | [GSW]",
          "ECH | [PPJ] | [6405CR]",
          "FES-1 /LAUC-2/EG-3 | [JAG/NS/ADP] | [9511L/6503T/9407DH]",
          null,
          "Lunch",
          "BME | [GSW] | [6304CR]",
          "LAUC-1/LS-2/ENG-3 | [NGU/RTJ/SPG] | [6503T/6409CR/6507L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "BME #",
              "[GSW]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[PPJ]",
              "[6405CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "FES-1 /LAUC-2/EG-3",
              "[JAG/NS/ADP]",
              "[9511L/6503T/9407DH]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "BME",
              "[GSW]",
              "[6304CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LAUC-1/LS-2/ENG-3",
              "[NGU/RTJ/SPG]",
              "[6503T/6409CR/6507L]"
            ],
            false
          ]
        ]
      },
      "C": {
        "branch": "Mech",
        "raw_cells": [
          "EG # | [JDG]",
          "LAUC | [MSP] | [6402CR]",
          "IKS | [JSC] | [6402CR]",
          "Lunch",
          "LAUC-1/EG-2/ECH-3 | [MSP/JDG/APK] | [6505L/9407DH/6407L]",
          null,
          "EG-1/ECH-2/ENG-3 | [JDG/APK/JL] | [9407DH/6407L/6504L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "EG #",
              "[JDG]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[MSP]",
              "[6402CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "IKS",
              "[JSC]",
              "[6402CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LAUC-1/EG-2/ECH-3",
              "[MSP/JDG/APK]",
              "[6505L/9407DH/6407L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "EG-1/ECH-2/ENG-3",
              "[JDG/APK/JL]",
              "[9407DH/6407L/6504L]"
            ],
            false
          ]
        ]
      },
      "D": {
        "branch": "E & TC",
        "raw_cells": [
          "ECH-1/LS-2/FEE-3 | [SKJ/BSS/VVP] | [6407L/6401CR/6506L]",
          null,
          "LAUC | [LAS] | [6501CR]",
          "Lunch",
          "ECH | [SKJ] | [6402CR]",
          "IKS | [PSP] | [6402CR]",
          "Empowerment | Hour",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "ECH-1/LS-2/FEE-3",
              "[SKJ/BSS/VVP]",
              "[6407L/6401CR/6506L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[LAS]",
              "[6501CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "ECH",
              "[SKJ]",
              "[6402CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "IKS",
              "[PSP]",
              "[6402CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "E": {
        "branch": "E & TC",
        "raw_cells": [
          "PPS | [SVP] | [6502CR]",
          "LAUC | [RGT] | [6509CR]",
          "ECH | [SKJ] | [6509CR]",
          "Lunch",
          "PPS-1/FEE-2/ENG-3 | [PNM/KSP/SPG] | [IOTL/6507L/6504L]",
          null,
          "LAUC-1/ENG-2/LAUC-3 | [DBK/RT/SUP] | [IOTL/6418L/6505L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "PPS",
              "[SVP]",
              "[6502CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[RGT]",
              "[6509CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[SKJ]",
              "[6509CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "PPS-1/FEE-2/ENG-3",
              "[PNM/KSP/SPG]",
              "[IOTL/6507L/6504L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LAUC-1/ENG-2/LAUC-3",
              "[DBK/RT/SUP]",
              "[IOTL/6418L/6505L]"
            ],
            false
          ]
        ]
      },
      "F": {
        "branch": "E & TC",
        "raw_cells": [
          "LAUC-1/ENG-2/ECH-3 | [SRS/PRP/FSB] | [6503T/6505L/6408L]",
          null,
          "LAUC | [SRS] | [6406CR]",
          "Lunch",
          "COI | [PRP] | [6502CR]",
          "LAUC # | [SRS]",
          "Empowerment | Hour",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LAUC-1/ENG-2/ECH-3",
              "[SRS/PRP/FSB]",
              "[6503T/6505L/6408L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[SRS]",
              "[6406CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "COI",
              "[PRP]",
              "[6502CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "LAUC #",
              "[SRS]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "G": {
        "branch": "VLSI",
        "raw_cells": [
          "Empowerment | Hour",
          "PPS | [VKH] | [6309CR]",
          "ECH-1/ENG-2/FEE-3 | [FSB/REG/VVP] | [6408L/6304CR/6506L]",
          null,
          "Lunch",
          "ECH | [FSB] | [6510CR]",
          "LAUC # | [MSP]",
          "FEE # | [VVP]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ],
          [
            1,
            1,
            [
              "PPS",
              "[VKH]",
              "[6309CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ECH-1/ENG-2/FEE-3",
              "[FSB/REG/VVP]",
              "[6408L/6304CR/6506L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[FSB]",
              "[6510CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC #",
              "[MSP]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "FEE #",
              "[VVP]"
            ],
            false
          ]
        ]
      },
      "H": {
        "branch": "Civil",
        "raw_cells": [
          "Empowerment | Hour",
          "EM | [PVK] | [6304CR]",
          "COI | [GM] | [6405CR]",
          "Lunch",
          "ECH | [SSS] | [6405CR]",
          "IKS | [SHP] | [6405CR]",
          "LS-1/EM-2/ECH-3 | [NS/PVK/SSS] | [6402CR/9304L/6408L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EM",
              "[PVK]",
              "[6304CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "COI",
              "[GM]",
              "[6405CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "ECH",
              "[SSS]",
              "[6405CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "IKS",
              "[SHP]",
              "[6405CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1/EM-2/ECH-3",
              "[NS/PVK/SSS]",
              "[6402CR/9304L/6408L]"
            ],
            false
          ]
        ]
      },
      "I": {
        "branch": "Civil RL",
        "raw_cells": [
          "ECE | [STM] | [6409CR]",
          "ECH | [RTJ] | [6409CR]",
          "ECH-1/LAUC-2 | [RTJ/DBK] | [6407L/6505L]",
          null,
          "Lunch",
          "EM | [PVK] | [6302CR]",
          "IKS | [SAS] | [6302CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "ECE",
              "[STM]",
              "[6409CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[RTJ]",
              "[6409CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ECH-1/LAUC-2",
              "[RTJ/DBK]",
              "[6407L/6505L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EM",
              "[PVK]",
              "[6302CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "IKS",
              "[SAS]",
              "[6302CR]"
            ],
            false
          ]
        ]
      },
      "J": {
        "branch": "Comp",
        "raw_cells": [
          "DECO # | [TD]",
          "DECO | [TD] | [6510CR]",
          "COI | [SHP] | [6510CR]",
          "Lunch",
          "WDL-1/DECO-2/CTPS-3 | [RS/TD/TS] | [5404L/5405L/5308L]",
          null,
          "EPH | [SKK] | [6305CR]",
          "EPH # | [SKK]",
          "Empowerment | Hour"
        ],
        "events": [
          [
            0,
            0,
            [
              "DECO #",
              "[TD]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "DECO",
              "[TD]",
              "[6510CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "COI",
              "[SHP]",
              "[6510CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "WDL-1/DECO-2/CTPS-3",
              "[RS/TD/TS]",
              "[5404L/5405L/5308L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "EPH",
              "[SKK]",
              "[6305CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "EPH #",
              "[SKK]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "K": {
        "branch": "Comp",
        "raw_cells": [
          "EPH # | [MRP]",
          "EPH | [MRP] | [6515CR]",
          "DECO | [YCD] | [6515CR]",
          "Lunch",
          "LAUC-1/WDL-2/DECO-3 | [SZB/IJ/YCD] | [6503T/6517L/6518L]",
          null,
          "DECO # | [YCD]",
          "CTPS # | [TS]",
          "Empowerment | Hour"
        ],
        "events": [
          [
            0,
            0,
            [
              "EPH #",
              "[MRP]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[MRP]",
              "[6515CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DECO",
              "[YCD]",
              "[6515CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LAUC-1/WDL-2/DECO-3",
              "[SZB/IJ/YCD]",
              "[6503T/6517L/6518L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DECO #",
              "[YCD]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "CTPS #",
              "[TS]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "L": {
        "branch": "Comp",
        "raw_cells": [
          "EPH-2/ENG-3 | [DAA/VAG] | [6418L/6416CR]",
          null,
          "WDL-1/LAUC-2/WDL-3 | [RS/SUP/IJ]] | [6517L/6518L/5308L]",
          null,
          "Lunch",
          "LAUC | [SUP] | [6406CR]",
          "EPH | [MRP] | [6406CR]",
          "DECO # | [YCD]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EPH-2/ENG-3",
              "[DAA/VAG]",
              "[6418L/6416CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "WDL-1/LAUC-2/WDL-3",
              "[RS/SUP/IJ]]",
              "[6517L/6518L/5308L]"
            ],
            true
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "LAUC",
              "[SUP]",
              "[6406CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "EPH",
              "[MRP]",
              "[6406CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "DECO #",
              "[YCD]"
            ],
            false
          ]
        ]
      },
      "M": {
        "branch": "Comp",
        "raw_cells": [
          "COI | [RT] | [6501CR]",
          "LAUC | [AMP] | [6501CR]",
          "CTPS-1/LAUC-2/ENG-3 | [SG/AMP/SY] | [NEW-CC/6504L/6416CR",
          null,
          "Lunch",
          "DECO | [PK] | [6409CR]",
          "LAUC # | [AMP]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "COI",
              "[RT]",
              "[6501CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[AMP]",
              "[6501CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "CTPS-1/LAUC-2/ENG-3",
              "[SG/AMP/SY]",
              "[NEW-CC/6504L/6416CR"
            ],
            true
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DECO",
              "[PK]",
              "[6409CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC #",
              "[AMP]"
            ],
            false
          ]
        ]
      },
      "N": {
        "branch": "Comp-R",
        "raw_cells": [
          "CTPS-1/LS-2/EPH-3 | [AB/SSM/MBK] | [NEW-CC/6406CR/6417L]",
          null,
          "LAUC | [SSM] | [6502CR]",
          "Lunch",
          "EPH | [MBK] | [6501CR]",
          "COI | [GM] | [6501CR]",
          "EPH-1/ENG-2/LS-3 | [MBK/SY/SSM] | [6417L/6416CR/6401CR]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "CTPS-1/LS-2/EPH-3",
              "[AB/SSM/MBK]",
              "[NEW-CC/6406CR/6417L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[SSM]",
              "[6502CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "EPH",
              "[MBK]",
              "[6501CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[GM]",
              "[6501CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "EPH-1/ENG-2/LS-3",
              "[MBK/SY/SSM]",
              "[6417L/6416CR/6401CR]"
            ],
            false
          ]
        ]
      },
      "O": {
        "branch": "IT",
        "raw_cells": [
          "WDL-1/ENG-2/WDL-3 | [SAT/VS/MK] | [5310L/6507L/5302L]",
          null,
          "EPH-1/DEL-2/WDL-3 | [ARK/RVT/SAT] | [6418L/5406L/5402L]",
          null,
          "Lunch",
          "EPH | [ARK] | [6509CR]",
          "DM | [SAT] | [6509CR]",
          "DELD # | [RVT]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-1/ENG-2/WDL-3",
              "[SAT/VS/MK]",
              "[5310L/6507L/5302L]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "EPH-1/DEL-2/WDL-3",
              "[ARK/RVT/SAT]",
              "[6418L/5406L/5402L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[ARK]",
              "[6509CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DM",
              "[SAT]",
              "[6509CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "DELD #",
              "[RVT]"
            ],
            false
          ]
        ]
      },
      "P": {
        "branch": "IT",
        "raw_cells": [
          "DEL-3 | [SSD] | [5406L]",
          null,
          "DM | [JAM] | [6401CR]",
          "LAUC | [ANV] | [6401CR]",
          "Lunch",
          "COI | [SY] | [6305CR]",
          "LS-1/LAUC-2 | [ARK/ANV] | [6405CR/NEW-CC]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "DEL-3",
              "[SSD]",
              "[5406L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DM",
              "[JAM]",
              "[6401CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "LAUC",
              "[ANV]",
              "[6401CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[SY]",
              "[6305CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1/LAUC-2",
              "[ARK/ANV]",
              "[6405CR/NEW-CC]"
            ],
            false
          ]
        ]
      },
      "Q": {
        "branch": "AI-ML",
        "raw_cells": [
          "LAUC # | [NGU]",
          "DM | [PJ] | [6310CR]",
          "EPH-1/DECO-2/PSCP 3 | [AAS/PP/PJ] | [6417L/5302L/5305L]",
          null,
          "Lunch",
          "EPH | [AAS] | [6515CR]",
          "COI | [BSD] | [6515CR]",
          "Empowerment | Hour",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[NGU]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "DM",
              "[PJ]",
              "[6310CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "EPH-1/DECO-2/PSCP 3",
              "[AAS/PP/PJ]",
              "[6417L/5302L/5305L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[AAS]",
              "[6515CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[BSD]",
              "[6515CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "R": {
        "branch": "AI-ML",
        "raw_cells": [
          "Empowerment | Hour",
          "EPH | [AAS] | [6502CR]",
          "ENG-1/PSCP 2/ENG-3 | [SPG/AAD/VAG] | [6507L/5311L/6310CR]",
          null,
          "Lunch",
          "DM | [SBB] | [6502CR]",
          "",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[AAS]",
              "[6502CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ENG-1/PSCP 2/ENG-3",
              "[SPG/AAD/VAG]",
              "[6507L/5311L/6310CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DM",
              "[SBB]",
              "[6502CR]"
            ],
            false
          ]
        ]
      }
    },
    "Tuesday": {
      "A": {
        "branch": "Mech",
        "raw_cells": [
          "FES-1 /LAUC-2/EG-3 | [PPM/RGT/AVS] | [9511L/6504L/9407DH]",
          null,
          "ECH | [PPJ] | [6401CR]",
          "Lunch",
          "FES | [PPM] | [6401CR]",
          "IKS | [GZ] | [6401CR]",
          "LS-1 | [ARK] | [6402CR]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "FES-1 /LAUC-2/EG-3",
              "[PPM/RGT/AVS]",
              "[9511L/6504L/9407DH]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[PPJ]",
              "[6401CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "FES",
              "[PPM]",
              "[6401CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "IKS",
              "[GZ]",
              "[6401CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1",
              "[ARK]",
              "[6402CR]"
            ],
            false
          ]
        ]
      },
      "B": {
        "branch": "Mech",
        "raw_cells": [
          "EG | [ADP] | [6402CR]",
          "LAUC | [NGU] | [6402CR]",
          "IKS | [GZ] | [6402CR]",
          "Lunch",
          "ECH-1/EG-2/ECH-3 | [PPJ/ADP/RTJ] | [6407L/9407DH/6408L]",
          null,
          "FES | [JAG] | [6302CR]",
          "LAUC # | [NGU]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "EG",
              "[ADP]",
              "[6402CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[NGU]",
              "[6402CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "IKS",
              "[GZ]",
              "[6402CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ECH-1/EG-2/ECH-3",
              "[PPJ/ADP/RTJ]",
              "[6407L/9407DH/6408L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "FES",
              "[JAG]",
              "[6302CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "LAUC #",
              "[NGU]"
            ],
            false
          ]
        ]
      },
      "C": {
        "branch": "Mech",
        "raw_cells": [
          "Empowerment | Hour",
          "BME | [ADP] | [6302CR]",
          "ENG-1/EG- 2/LAUC-3 | [RT/JDG/MSP] | [6310CR/9407DH/6505L]",
          null,
          "Lunch",
          "ECH | [APK] | [6302CR]",
          "LS-1/LS-2/EG-3 | [MSP/SRS/HHK] | [6502CR/6515CR/9407DH]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ],
          [
            1,
            1,
            [
              "BME",
              "[ADP]",
              "[6302CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ENG-1/EG- 2/LAUC-3",
              "[RT/JDG/MSP]",
              "[6310CR/9407DH/6505L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[APK]",
              "[6302CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1/LS-2/EG-3",
              "[MSP/SRS/HHK]",
              "[6502CR/6515CR/9407DH]"
            ],
            false
          ]
        ]
      },
      "D": {
        "branch": "E & TC",
        "raw_cells": [
          "PPS-1/FEE-2/ENG-3 | [SVP/SSS/VAG] | [6508L/6506L/6505L]",
          null,
          "ECH | [SKJ] | [6510CR]",
          "Lunch",
          "ENG-1/LAUC-2/LS-3 | [VS/LAS/BSS] | [6505L/6503T/6502CR]",
          null,
          "FEE | [SSS] | [6406CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "PPS-1/FEE-2/ENG-3",
              "[SVP/SSS/VAG]",
              "[6508L/6506L/6505L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[SKJ]",
              "[6510CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ENG-1/LAUC-2/LS-3",
              "[VS/LAS/BSS]",
              "[6505L/6503T/6502CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "FEE",
              "[SSS]",
              "[6406CR]"
            ],
            false
          ]
        ]
      },
      "E": {
        "branch": "E & TC",
        "raw_cells": [
          "",
          "Empowerment | Hour",
          "PPS # | [SVP]",
          "Lunch",
          "FEE | [KSP] | [6402CR]",
          "IKS | [PSP] | [6402CR]",
          "LS-1/LAUC-2/LS-3 | [RGT/SUP/APK] | [6401CR/6503T/6405CR]",
          null,
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ],
          [
            2,
            2,
            [
              "PPS #",
              "[SVP]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "FEE",
              "[KSP]",
              "[6402CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "IKS",
              "[PSP]",
              "[6402CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1/LAUC-2/LS-3",
              "[RGT/SUP/APK]",
              "[6401CR/6503T/6405CR]"
            ],
            false
          ]
        ]
      },
      "F": {
        "branch": "E & TC",
        "raw_cells": [
          "ENG-1/LS-2/LS-3 | [PRP/APK/FSB] | [6408L/6502CR/6405CR]",
          null,
          "FEE | [VVP] | [6409CR]",
          "Lunch",
          "PPS-1/FEE-2/ENG-3 | [PNM/VVP/PRP] | [6506L/6507L/6504L]",
          null,
          "IKS | [PSP] | [6510CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "ENG-1/LS-2/LS-3",
              "[PRP/APK/FSB]",
              "[6408L/6502CR/6405CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "FEE",
              "[VVP]",
              "[6409CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "PPS-1/FEE-2/ENG-3",
              "[PNM/VVP/PRP]",
              "[6506L/6507L/6504L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "IKS",
              "[PSP]",
              "[6510CR]"
            ],
            false
          ]
        ]
      },
      "G": {
        "branch": "VLSI",
        "raw_cells": [
          "",
          "FEE | [VVP] | [6301CR]",
          "LS-1/ECH-2/PPS-3 | [GM/FSB/VKH] | [6508L/6408L/6109L]",
          null,
          "Lunch",
          "IKS | [SAS] | [6409CR]",
          "ECH # | [FSB]",
          "PPS # | [VKH]",
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "FEE",
              "[VVP]",
              "[6301CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LS-1/ECH-2/PPS-3",
              "[GM/FSB/VKH]",
              "[6508L/6408L/6109L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "IKS",
              "[SAS]",
              "[6409CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "ECH #",
              "[FSB]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "PPS #",
              "[VKH]"
            ],
            false
          ]
        ]
      },
      "H": {
        "branch": "Civil",
        "raw_cells": [
          "",
          "EM | [PVK] | [6406CR]",
          "ECH | [SSS] | [6406CR]",
          "Lunch",
          "ECE | [TSK] | [6406CR]",
          "LAUC | [NS] | [6406CR]",
          "EM-1/ECH-2/ENG-3 | [PVK/SSS/RT] | [9304L/6407L/6504L]",
          null,
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "EM",
              "[PVK]",
              "[6406CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[SSS]",
              "[6406CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "ECE",
              "[TSK]",
              "[6406CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "LAUC",
              "[NS]",
              "[6406CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "EM-1/ECH-2/ENG-3",
              "[PVK/SSS/RT]",
              "[9304L/6407L/6504L]"
            ],
            false
          ]
        ]
      },
      "I": {
        "branch": "Civil RL",
        "raw_cells": [
          "LAUC | [DBK] | [6510CR]",
          "ECH | [RTJ] | [6510CR]",
          "EM-1/ENG-2 | [PVK/VAG] | [9304L/6418L]",
          null,
          "Lunch",
          "EM # | [PVK]",
          "ECH # | [RTJ]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC",
              "[DBK]",
              "[6510CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[RTJ]",
              "[6510CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "EM-1/ENG-2",
              "[PVK/VAG]",
              "[9304L/6418L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EM #",
              "[PVK]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "ECH #",
              "[RTJ]"
            ],
            false
          ]
        ]
      },
      "J": {
        "branch": "Comp",
        "raw_cells": [
          "LAUC | [GNT] | [6304CR]",
          "EPH | [SKK] | [6304CR]",
          "LAUC-1/EPH-2/WDL-3 | [GNT/SKK/RS] | [6503T/6417L/6517L]",
          null,
          "Lunch",
          "COI | [SHP] | [6510CR]",
          "ENG-2 | [MD] | [6408L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC",
              "[GNT]",
              "[6304CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[SKK]",
              "[6304CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LAUC-1/EPH-2/WDL-3",
              "[GNT/SKK/RS]",
              "[6503T/6417L/6517L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[SHP]",
              "[6510CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ENG-2",
              "[MD]",
              "[6408L]"
            ],
            false
          ]
        ]
      },
      "K": {
        "branch": "Comp",
        "raw_cells": [
          "CTPS-1/LS-2/ENG-3 | [TS/REG/SHP] | [NEW-CC/6401CR/6407L]",
          null,
          "EPH | [MRP] | [6502CR]",
          "Lunch",
          "WDL-1/DECO-2/CTPS-3 | [YCD/TD/TS] | [6012L/6013L/6014L]",
          null,
          "COI | [SAS] | [6509CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "CTPS-1/LS-2/ENG-3",
              "[TS/REG/SHP]",
              "[NEW-CC/6401CR/6407L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "EPH",
              "[MRP]",
              "[6502CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "WDL-1/DECO-2/CTPS-3",
              "[YCD/TD/TS]",
              "[6012L/6013L/6014L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[SAS]",
              "[6509CR]"
            ],
            false
          ]
        ]
      },
      "L": {
        "branch": "Comp",
        "raw_cells": [
          "EPH # | [MRP]",
          "DECO | [YCD] | [6309CR]",
          "LAUC-1/ENG-2/DECO-3 | [SUP/REG/TD] | [6012L/6407L/6110L]",
          null,
          "Lunch",
          "EPH | [MRP] | [6515CR]",
          "DECO-1/CTPS-2/WDL-3 | [YCD/SG/IJ] | [6012L/6013L/6014L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "EPH #",
              "[MRP]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "DECO",
              "[YCD]",
              "[6309CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LAUC-1/ENG-2/DECO-3",
              "[SUP/REG/TD]",
              "[6012L/6407L/6110L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[MRP]",
              "[6515CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "DECO-1/CTPS-2/WDL-3",
              "[YCD/SG/IJ]",
              "[6012L/6013L/6014L]"
            ],
            false
          ]
        ]
      },
      "M": {
        "branch": "Comp",
        "raw_cells": [
          "CTPS # | [SG]",
          "EPH # | [DAA]",
          "DECO | [PK] | [6509CR]",
          "Lunch",
          "ENG-1/WDL-2/EPH-3 | [SY/RT/DAA] | [NEW-CC/6519L/6418L]",
          null,
          "EPH-1/ENG-2/WDL-3 | [DAA/SY/RT] | [6418L/6505L/6517L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "CTPS #",
              "[SG]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH #",
              "[DAA]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DECO",
              "[PK]",
              "[6509CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ENG-1/WDL-2/EPH-3",
              "[SY/RT/DAA]",
              "[NEW-CC/6519L/6418L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "EPH-1/ENG-2/WDL-3",
              "[DAA/SY/RT]",
              "[6418L/6505L/6517L]"
            ],
            false
          ]
        ]
      },
      "N": {
        "branch": "Comp-R",
        "raw_cells": [
          "LS-1/EPH-2/WDL-3 | [ASB/MBK/MR] | [6509CR/6417L/6503T]",
          null,
          "LAUC-1/WDL-2/DECO-3 | [SSM/MR/SV] | [NEW-CC/6518L/IOTL]",
          null,
          "Lunch",
          "EPH | [MBK] | [6501CR]",
          "LAUC | [SSM] | [6501CR]",
          "EPH # | [MBK]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LS-1/EPH-2/WDL-3",
              "[ASB/MBK/MR]",
              "[6509CR/6417L/6503T]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LAUC-1/WDL-2/DECO-3",
              "[SSM/MR/SV]",
              "[NEW-CC/6518L/IOTL]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[MBK]",
              "[6501CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC",
              "[SSM]",
              "[6501CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "EPH #",
              "[MBK]"
            ],
            false
          ]
        ]
      },
      "O": {
        "branch": "IT",
        "raw_cells": [
          "DEL-1/LS-2/LS-3 | [RVT/AMP/VS] | [5406L/6409CR/6501CR]",
          null,
          "LAUC | [LAS] | [6501CR]",
          "Lunch",
          "COI | [RT] | [6501CR]",
          "Empowerment | Hour",
          "",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "DEL-1/LS-2/LS-3",
              "[RVT/AMP/VS]",
              "[5406L/6409CR/6501CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[LAS]",
              "[6501CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "COI",
              "[RT]",
              "[6501CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "P": {
        "branch": "IT",
        "raw_cells": [
          "EPH # | [ARK]",
          "DELD | [SSD] | [6310CR]",
          "DEL-1/WDL-2/ENG-3 | [SSD/MK/JL] | [5406L/5403L/6504L]",
          null,
          "Lunch",
          "EPH | [ARK] | [6509CR]",
          "LAUC # | [ANV]",
          "DELD # | [SSD]",
          "DM # | [JAM]"
        ],
        "events": [
          [
            0,
            0,
            [
              "EPH #",
              "[ARK]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "DELD",
              "[SSD]",
              "[6310CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "DEL-1/WDL-2/ENG-3",
              "[SSD/MK/JL]",
              "[5406L/5403L/6504L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[ARK]",
              "[6509CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC #",
              "[ANV]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "DELD #",
              "[SSD]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "DM #",
              "[JAM]"
            ],
            false
          ]
        ]
      },
      "Q": {
        "branch": "AI-ML",
        "raw_cells": [
          "DECO # | [JK]",
          "EPH # | [AAS]",
          "LAUC | [NGU] | [6405CR]",
          "DM | [PJ] | [6405CR]",
          "Lunch",
          "COI | [BSD] | [6304CR]",
          "PSCP 1/PSCP-2/DECO-3 | [PJ/AAD/PP] | [5302L/6109L//5305L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "DECO #",
              "[JK]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH #",
              "[AAS]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[NGU]",
              "[6405CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "DM",
              "[PJ]",
              "[6405CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[BSD]",
              "[6304CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "PSCP 1/PSCP-2/DECO-3",
              "[PJ/AAD/PP]",
              "[5302L/6109L//5305L]"
            ],
            false
          ]
        ]
      },
      "R": {
        "branch": "AI-ML",
        "raw_cells": [
          "LAUC | [SSM] | [6515CR]",
          "DECO | [JK] | [6515CR]",
          "EPH | [AAS] | [6515CR]",
          "Lunch",
          "EPH-1/LS-2/PSCP 3 | [AAS/SKJ/PJ] | [6417L/6405CR/5305L]",
          null,
          "DECO # | [JK]",
          "LAUC # | [SSM]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC",
              "[SSM]",
              "[6515CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "DECO",
              "[JK]",
              "[6515CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "EPH",
              "[AAS]",
              "[6515CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "EPH-1/LS-2/PSCP 3",
              "[AAS/SKJ/PJ]",
              "[6417L/6405CR/5305L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DECO #",
              "[JK]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "LAUC #",
              "[SSM]"
            ],
            false
          ]
        ]
      }
    },
    "Wednesday": {
      "A": {
        "branch": "Mech",
        "raw_cells": [
          "EG-2/ENG-3 | [AVS/RT] | [9407DH/6507L]",
          null,
          "IKS | [GZ] | [6406CR]",
          "Lunch",
          "ECH-1/FES-2/EG-3 | [PPJ/PPM/AVS] | [6407L/9511L/9407DH]",
          null,
          "BME | [GSW] | [6304CR]",
          "LAUC # | [RGT]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EG-2/ENG-3",
              "[AVS/RT]",
              "[9407DH/6507L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "IKS",
              "[GZ]",
              "[6406CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ECH-1/FES-2/EG-3",
              "[PPJ/PPM/AVS]",
              "[6407L/9511L/9407DH]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "BME",
              "[GSW]",
              "[6304CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "LAUC #",
              "[RGT]"
            ],
            false
          ]
        ]
      },
      "B": {
        "branch": "Mech",
        "raw_cells": [
          "FES # | [JAG]",
          "ECH | [PPJ] | [6510CR]",
          "ENG-1/EG-2/LAUC-3 | [JL/ADP/NS] | [6416CR/9407DH/6012L]",
          null,
          "Lunch",
          "IKS | [GZ] | [6401CR]",
          "COI | [VAG] | [6401CR]",
          "ECH # | [PPJ]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "FES #",
              "[JAG]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[PPJ]",
              "[6510CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ENG-1/EG-2/LAUC-3",
              "[JL/ADP/NS]",
              "[6416CR/9407DH/6012L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "IKS",
              "[GZ]",
              "[6401CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[VAG]",
              "[6401CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "ECH #",
              "[PPJ]"
            ],
            false
          ]
        ]
      },
      "C": {
        "branch": "Mech",
        "raw_cells": [
          "FES # | [JAG]",
          "FES | [JAG] | [6402CR]",
          "ECH | [APK] | [6402CR]",
          "Lunch",
          "FES-1 /ENG-2/LS-3 | [JAG/RT/BSS] | [9512L/6505L/6402CR]",
          null,
          "BME | [ADP] | [6102CR]",
          "ECH # | [APK]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "FES #",
              "[JAG]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "FES",
              "[JAG]",
              "[6402CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[APK]",
              "[6402CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "FES-1 /ENG-2/LS-3",
              "[JAG/RT/BSS]",
              "[9512L/6505L/6402CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "BME",
              "[ADP]",
              "[6102CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "ECH #",
              "[APK]"
            ],
            false
          ]
        ]
      },
      "D": {
        "branch": "E & TC",
        "raw_cells": [
          "ECH # | [SKJ]",
          "ECH | [SKJ] | [6416CR]",
          "LAUC-1/ENG-2/ECH-3 | [LAS/VAG/SKJ] | [6505L/6310CR/6407L]",
          null,
          "Lunch",
          "PPS | [SVP] | [6510CR]",
          "COI | [PRP] | [6510CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "ECH #",
              "[SKJ]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[SKJ]",
              "[6416CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LAUC-1/ENG-2/ECH-3",
              "[LAS/VAG/SKJ]",
              "[6505L/6310CR/6407L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "PPS",
              "[SVP]",
              "[6510CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[PRP]",
              "[6510CR]"
            ],
            false
          ]
        ]
      },
      "E": {
        "branch": "E & TC",
        "raw_cells": [
          "LAUC # | [RGT]",
          "COI | [PRP] | [6409CR]",
          "FEE | [KSP] | [6409CR]",
          "Lunch",
          "FEE-1/PPS-2/ECH-3 | [KSP/PNM/APK] | [6507L/6506L/6408L]",
          null,
          "IKS | [PSP] | [6409CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[RGT]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "COI",
              "[PRP]",
              "[6409CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "FEE",
              "[KSP]",
              "[6409CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "FEE-1/PPS-2/ECH-3",
              "[KSP/PNM/APK]",
              "[6507L/6506L/6408L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "IKS",
              "[PSP]",
              "[6409CR]"
            ],
            false
          ]
        ]
      },
      "F": {
        "branch": "E & TC",
        "raw_cells": [
          "PPS # | [PNM]",
          "PPS | [PNM] | [6502CR]",
          "LAUC | [SRS] | [6502CR]",
          "Lunch",
          "FEE | [VVP] | [6405CR]",
          "ECH | [FSB] | [6405CR]",
          "FEE-1/PPS-2/LAUC-3 | [VVP/PNM/SRS] | [6507L/6506L/6503T]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "PPS #",
              "[PNM]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "PPS",
              "[PNM]",
              "[6502CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[SRS]",
              "[6502CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "FEE",
              "[VVP]",
              "[6405CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[FSB]",
              "[6405CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "FEE-1/PPS-2/LAUC-3",
              "[VVP/PNM/SRS]",
              "[6507L/6506L/6503T]"
            ],
            false
          ]
        ]
      },
      "G": {
        "branch": "VLSI",
        "raw_cells": [
          "ECH | [FSB] | [6401CR]",
          "IKS | [SAS] | [6401CR]",
          "FEE-1/PPS-2/LAUC-3 | [VVP/VKH/MSP] | [6506L/6109L/6504L]",
          null,
          "Lunch",
          "PPS | [VKH] | [6501CR]",
          "LAUC | [MSP] | [6501CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "ECH",
              "[FSB]",
              "[6401CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "IKS",
              "[SAS]",
              "[6401CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "FEE-1/PPS-2/LAUC-3",
              "[VVP/VKH/MSP]",
              "[6506L/6109L/6504L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "PPS",
              "[VKH]",
              "[6501CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC",
              "[MSP]",
              "[6501CR]"
            ],
            false
          ]
        ]
      },
      "H": {
        "branch": "Civil",
        "raw_cells": [
          "",
          "EM # | [PVK]",
          "ECH # | [SSS]",
          "Lunch",
          "IKS | [SHP] | [6409CR]",
          "COI | [GM] | [6409CR]",
          "LS-2/LAUC-3 | [BSS/NS] | [6405CR/6504L]",
          null,
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "EM #",
              "[PVK]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH #",
              "[SSS]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "IKS",
              "[SHP]",
              "[6409CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[GM]",
              "[6409CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-2/LAUC-3",
              "[BSS/NS]",
              "[6405CR/6504L]"
            ],
            false
          ]
        ]
      },
      "I": {
        "branch": "Civil RL",
        "raw_cells": [
          "LS-1/ECH-2 | [DBK/RTJ] | [6405CR/6408L]",
          null,
          "LAUC-1/LS-2 | [DBK/RTJ] | [IOTL/6408L]",
          null,
          "Lunch",
          "ECE | [STM] | [6305CR]",
          "EM | [PVK] | [6305CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LS-1/ECH-2",
              "[DBK/RTJ]",
              "[6405CR/6408L]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LAUC-1/LS-2",
              "[DBK/RTJ]",
              "[IOTL/6408L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECE",
              "[STM]",
              "[6305CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "EM",
              "[PVK]",
              "[6305CR]"
            ],
            false
          ]
        ]
      },
      "J": {
        "branch": "Comp",
        "raw_cells": [
          "WDL-1/LAUC-2/ENG-3 | [RS/GNT/MD] | [6517L/6503T/6504L]",
          null,
          "EPH | [SKK] | [6510CR]",
          "Lunch",
          "LS-1/WDL-2/DECO-3 | [SKK/IJ/TD] | [6515CR/6013L/6014L]",
          null,
          "CTPS | [TS] | [6302CR]",
          "CTPS # | [TS]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-1/LAUC-2/ENG-3",
              "[RS/GNT/MD]",
              "[6517L/6503T/6504L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "EPH",
              "[SKK]",
              "[6510CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LS-1/WDL-2/DECO-3",
              "[SKK/IJ/TD]",
              "[6515CR/6013L/6014L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "CTPS",
              "[TS]",
              "[6302CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "CTPS #",
              "[TS]"
            ],
            false
          ]
        ]
      },
      "K": {
        "branch": "Comp",
        "raw_cells": [
          "EPH-1/WDL-2/LS-3 | [ARK/IJ/SZB] | [6417L/NEW-CC/6501CR]",
          null,
          "CTPS | [TS] | [6405CR]",
          "Lunch",
          "CTPS | [TS] | [6502CR]",
          "COI | [SAS] | [6502CR]",
          "ENG-1/ENG-2/EPH-3 | [MD/REG/MRP] | [6407L/6505L/6417L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EPH-1/WDL-2/LS-3",
              "[ARK/IJ/SZB]",
              "[6417L/NEW-CC/6501CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "CTPS",
              "[TS]",
              "[6405CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "CTPS",
              "[TS]",
              "[6502CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[SAS]",
              "[6502CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ENG-1/ENG-2/EPH-3",
              "[MD/REG/MRP]",
              "[6407L/6505L/6417L]"
            ],
            false
          ]
        ]
      },
      "L": {
        "branch": "Comp",
        "raw_cells": [
          "LAUC # | [SUP]",
          "LAUC | [SUP] | [6509CR]",
          "CTPS | [SM] | [6509CR]",
          "Lunch",
          "CTPS-1/DECO-2/EPH-3 | [SG/YCD/DAA] | [6109L/6110L/6418L]",
          null,
          "WDL-1/LS-2 | [RS/SUP] | [6012L/6509CR]",
          null,
          "Empowerment | Hour"
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[SUP]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[SUP]",
              "[6509CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "CTPS",
              "[SM]",
              "[6509CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "CTPS-1/DECO-2/EPH-3",
              "[SG/YCD/DAA]",
              "[6109L/6110L/6418L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "WDL-1/LS-2",
              "[RS/SUP]",
              "[6012L/6509CR]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "M": {
        "branch": "Comp",
        "raw_cells": [
          "DECO # | [PK]",
          "EPH | [DAA] | [6301CR]",
          "DECO-1/DECO-3 | [YCD/TD] | [6013L/6014L]",
          null,
          "Lunch",
          "LAUC | [AMP] | [6509CR]",
          "WDL-1/LS-2/LS-3 | [RT/AMP/GZ] | [NEW-CC/6402CR/6502CR]",
          null,
          "Empowerment | Hour"
        ],
        "events": [
          [
            0,
            0,
            [
              "DECO #",
              "[PK]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[DAA]",
              "[6301CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "DECO-1/DECO-3",
              "[YCD/TD]",
              "[6013L/6014L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "LAUC",
              "[AMP]",
              "[6509CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "WDL-1/LS-2/LS-3",
              "[RT/AMP/GZ]",
              "[NEW-CC/6402CR/6502CR]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "N": {
        "branch": "Comp-R",
        "raw_cells": [
          "WDL-1/LAUC-2/ENG-3 | [MR/SSM/SY] | [6119L/6505L/6407L]",
          null,
          "DECO | [SV] | [6501CR]",
          "Lunch",
          "ENG-1/CTPS-2/WDL-3 | [SY/AB/MR] | [6504L/6517L/6318L]",
          null,
          "COI | [GM] | [6301CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-1/LAUC-2/ENG-3",
              "[MR/SSM/SY]",
              "[6119L/6505L/6407L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DECO",
              "[SV]",
              "[6501CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ENG-1/CTPS-2/WDL-3",
              "[SY/AB/MR]",
              "[6504L/6517L/6318L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[GM]",
              "[6301CR]"
            ],
            false
          ]
        ]
      },
      "O": {
        "branch": "IT",
        "raw_cells": [
          "ENG-1/WDL-2/ENG-3 | [VS/SAT/REG] | [6310CR/5403L/6418L]",
          null,
          "COI | [RT] | [6401CR]",
          "Lunch",
          "LS-1/EPH-2/DEL-3 | [AAS/ARK/RVT] | [6406CR/6417L/5406L]",
          null,
          "DM | [SAT] | [6515CR]",
          "DM # | [SAT]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "ENG-1/WDL-2/ENG-3",
              "[VS/SAT/REG]",
              "[6310CR/5403L/6418L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "COI",
              "[RT]",
              "[6401CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LS-1/EPH-2/DEL-3",
              "[AAS/ARK/RVT]",
              "[6406CR/6417L/5406L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DM",
              "[SAT]",
              "[6515CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "DM #",
              "[SAT]"
            ],
            false
          ]
        ]
      },
      "P": {
        "branch": "IT",
        "raw_cells": [
          "DEL-1 | [SSD] | [5406L]",
          null,
          "EPH-1/DEL-2/EPH-3 | [MRP/SSD/MBK] | [6418L/5406L/6417L]",
          null,
          "Lunch",
          "DM | [JAM] | [6416CR]",
          "LS-2/WDL-3 | [ANV/MK] | [6406CR/NEW-CC2]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "DEL-1",
              "[SSD]",
              "[5406L]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "EPH-1/DEL-2/EPH-3",
              "[MRP/SSD/MBK]",
              "[6418L/5406L/6417L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DM",
              "[JAM]",
              "[6416CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-2/WDL-3",
              "[ANV/MK]",
              "[6406CR/NEW-CC2]"
            ],
            false
          ]
        ]
      },
      "Q": {
        "branch": "AI-ML",
        "raw_cells": [
          "DECO-1/LS 2 | [PP/NGU] | [5305L/6406CR]",
          null,
          "PSCP 1/LAUC-2/ENG-3 | [PJ/NGU/BSD] | [5305L/6503T/6507L]",
          null,
          "Lunch",
          "DECO | [JK] | [6304CR]",
          "LS-3 | [MBK] | [6418L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "DECO-1/LS 2",
              "[PP/NGU]",
              "[5305L/6406CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "PSCP 1/LAUC-2/ENG-3",
              "[PJ/NGU/BSD]",
              "[5305L/6503T/6507L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DECO",
              "[JK]",
              "[6304CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-3",
              "[MBK]",
              "[6418L]"
            ],
            false
          ]
        ]
      },
      "R": {
        "branch": "AI-ML",
        "raw_cells": [
          "",
          "EPH | [AAS] | [6515CR]",
          "DM | [SBB] | [6515CR]",
          "Lunch",
          "PSCP 1/ENG-2/PSCP-3 | [PP/PRP/PJ] | [5305L/6301CR/5302L]",
          null,
          "COI | [BSD] | [6310CR]",
          "EPH # | [AAS]",
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "EPH",
              "[AAS]",
              "[6515CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DM",
              "[SBB]",
              "[6515CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "PSCP 1/ENG-2/PSCP-3",
              "[PP/PRP/PJ]",
              "[5305L/6301CR/5302L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[BSD]",
              "[6310CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "EPH #",
              "[AAS]"
            ],
            false
          ]
        ]
      }
    },
    "Thursday": {
      "A": {
        "branch": "Mech",
        "raw_cells": [
          "EG-1/ECH-2/LAUC-3 | [AVS/RTJ/RGT] | [9407DH/6407L/6503T]",
          null,
          "FES | [PPM] | [6304CR]",
          "Lunch",
          "BME | [GSW] | [6304CR]",
          "EG | [AVS] | [6304CR]",
          "BME # | [GSW]",
          "EG # | [AVS]",
          "Empowerment | Hour"
        ],
        "events": [
          [
            0,
            1,
            [
              "EG-1/ECH-2/LAUC-3",
              "[AVS/RTJ/RGT]",
              "[9407DH/6407L/6503T]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "FES",
              "[PPM]",
              "[6304CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "BME",
              "[GSW]",
              "[6304CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EG",
              "[AVS]",
              "[6304CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "BME #",
              "[GSW]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "EG #",
              "[AVS]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "B": {
        "branch": "Mech",
        "raw_cells": [
          "EG # | [ADP]",
          "LAUC | [NGU] | [6310CR]",
          "EG-1/ECH-2/FES-3 | [ADP/PPJ/JAG] | [9407DH/6407L/9413L]",
          null,
          "Lunch",
          "ECH | [PPJ] | [6402CR]",
          "COI | [VAG] | [6402CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "EG #",
              "[ADP]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[NGU]",
              "[6310CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "EG-1/ECH-2/FES-3",
              "[ADP/PPJ/JAG]",
              "[9407DH/6407L/9413L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[PPJ]",
              "[6402CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[VAG]",
              "[6402CR]"
            ],
            false
          ]
        ]
      },
      "C": {
        "branch": "Mech",
        "raw_cells": [
          "",
          "IKS | [JSC] | [6302CR]",
          "COI | [VAG] | [6302CR]",
          "Lunch",
          "ECH-1/FES-2/EG-3 | [APK/PPM/HHK] | [6407L/9511L/9407DH]",
          null,
          "EG | [JDG] | [6304CR]",
          "BME # | [ADP]",
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "IKS",
              "[JSC]",
              "[6302CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "COI",
              "[VAG]",
              "[6302CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ECH-1/FES-2/EG-3",
              "[APK/PPM/HHK]",
              "[6407L/9511L/9407DH]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "EG",
              "[JDG]",
              "[6304CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "BME #",
              "[ADP]"
            ],
            false
          ]
        ]
      },
      "D": {
        "branch": "E & TC",
        "raw_cells": [
          "IKS | [PSP] | [6401CR]",
          "COI | [PRP] | [6401CR]",
          "LAUC | [LAS] | [6401CR]",
          "Lunch",
          "FEE | [SSS] | [6401CR]",
          "FEE # | [SSS]",
          "LAUC # | [LAS]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "IKS",
              "[PSP]",
              "[6401CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "COI",
              "[PRP]",
              "[6401CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[LAS]",
              "[6401CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "FEE",
              "[SSS]",
              "[6401CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "FEE #",
              "[SSS]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC #",
              "[LAS]"
            ],
            false
          ]
        ]
      },
      "E": {
        "branch": "E & TC",
        "raw_cells": [
          "ECH # | [SKJ]",
          "ECH | [SKJ] | [6406CR]",
          "PPS | [SVP] | [6406CR]",
          "Lunch",
          "ENG-1/ECH-2/PPS-3 | [VAG/SKJ/PNM] | [6504L/6408L/6014L]",
          null,
          "LAUC | [RGT] | [6310CR]",
          "COI | [PRP] | [6310CR]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "ECH #",
              "[SKJ]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[SKJ]",
              "[6406CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "PPS",
              "[SVP]",
              "[6406CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ENG-1/ECH-2/PPS-3",
              "[VAG/SKJ/PNM]",
              "[6504L/6408L/6014L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "LAUC",
              "[RGT]",
              "[6310CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "COI",
              "[PRP]",
              "[6310CR]"
            ],
            false
          ]
        ]
      },
      "F": {
        "branch": "E & TC",
        "raw_cells": [
          "LS-1/ECH-2/PPS-3 | [SRS/FSB/PNM] | [6515CR/6408L/6506L]",
          null,
          "ECH-1/LAUC-2/FEE-3 | [FSB/SRS/VVP] | [6408L/NEW-CC3//6507L]",
          null,
          "Lunch",
          "ECH | [FSB] | [6502CR]",
          "IKS | [PSP] | [6502CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LS-1/ECH-2/PPS-3",
              "[SRS/FSB/PNM]",
              "[6515CR/6408L/6506L]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ECH-1/LAUC-2/FEE-3",
              "[FSB/SRS/VVP]",
              "[6408L/NEW-CC3//6507L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[FSB]",
              "[6502CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "IKS",
              "[PSP]",
              "[6502CR]"
            ],
            false
          ]
        ]
      },
      "G": {
        "branch": "VLSI",
        "raw_cells": [
          "",
          "FEE | [VVP] | [6304CR]",
          "ENG-1/LAUC-2/LS-3 | [REG/AMP/DBK] | [6310CR/6517LL/6515CR]",
          null,
          "Lunch",
          "COI | [SY] | [6310CR]",
          "LAUC-1/LS-2/ECH-3 | [MSP/DAA/APK] | [6503T/6515CR/6407L]",
          null,
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "FEE",
              "[VVP]",
              "[6304CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ENG-1/LAUC-2/LS-3",
              "[REG/AMP/DBK]",
              "[6310CR/6517LL/6515CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[SY]",
              "[6310CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LAUC-1/LS-2/ECH-3",
              "[MSP/DAA/APK]",
              "[6503T/6515CR/6407L]"
            ],
            false
          ]
        ]
      },
      "H": {
        "branch": "Civil",
        "raw_cells": [
          "LAUC # | [NS]",
          "LAUC | [NS] | [6502CR]",
          "ECE | [TSK] | [6502CR]",
          "Lunch",
          "LAUC-1/ENG-2/EM-3 | [NS/PRP/PVK] | [6503T/6505L/9304L]",
          null,
          "ECH-1 | [SSS] | [6408L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[NS]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[NS]",
              "[6502CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECE",
              "[TSK]",
              "[6502CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LAUC-1/ENG-2/EM-3",
              "[NS/PRP/PVK]",
              "[6503T/6505L/9304L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ECH-1",
              "[SSS]",
              "[6408L]"
            ],
            false
          ]
        ]
      },
      "I": {
        "branch": "Civil RL",
        "raw_cells": [
          "COI | [GM] | [6409CR]",
          "LAUC | [DBK] | [6409CR]",
          "ENG-1/EM-2 | [RT/PVK] | [6416CR/9304L]",
          null,
          "Lunch",
          "ECH | [RTJ] | [6405CR]",
          "",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "COI",
              "[GM]",
              "[6409CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[DBK]",
              "[6409CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ENG-1/EM-2",
              "[RT/PVK]",
              "[6416CR/9304L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[RTJ]",
              "[6405CR]"
            ],
            false
          ]
        ]
      },
      "J": {
        "branch": "Comp",
        "raw_cells": [
          "LAUC # | [GNT]",
          "LAUC | [GNT] | [6510CR]",
          "DECO | [TD] | [6510CR]",
          "Lunch",
          "ENG-1/CTPS-2/EPH-3 | [MD/TS/SKK] | [6418L/6013L/6417L]",
          null,
          "DECO-1/LS-2/WDL-3 | [TD/ASB/RS] | [6013L/6405CR/NEW-CC3]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[GNT]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[GNT]",
              "[6510CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DECO",
              "[TD]",
              "[6510CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ENG-1/CTPS-2/EPH-3",
              "[MD/TS/SKK]",
              "[6418L/6013L/6417L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "DECO-1/LS-2/WDL-3",
              "[TD/ASB/RS]",
              "[6013L/6405CR/NEW-CC3]"
            ],
            false
          ]
        ]
      },
      "K": {
        "branch": "Comp",
        "raw_cells": [
          "WDL-1/CTPS-2/LAUC-3 | [YCD/TS/SZB] | [6013L/6012L/6504L]",
          null,
          "LS-1/EPH-2/WDL-3 | [SZB/MRP/RS] | [6509CR/6417L/6013L]",
          null,
          "Lunch",
          "LAUC | [SZB] | [6509CR]",
          "DECO | [YCD] | [6509CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-1/CTPS-2/LAUC-3",
              "[YCD/TS/SZB]",
              "[6013L/6012L/6504L]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LS-1/EPH-2/WDL-3",
              "[SZB/MRP/RS]",
              "[6509CR/6417L/6013L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "LAUC",
              "[SZB]",
              "[6509CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DECO",
              "[YCD]",
              "[6509CR]"
            ],
            false
          ]
        ]
      },
      "L": {
        "branch": "Comp",
        "raw_cells": [
          "EPH-1/WDL-2/LS-3 | [MRP/IJ/SUP] | [6417L/6014L/6509CR]",
          null,
          "DECO | [YCD] | [6501CR]",
          "Lunch",
          "COI | [RT] | [6515CR]",
          "CTPS | [SM] | [6515CR]",
          "LS-1 | [MRP] | [6406CR]",
          null,
          "CTPS # | [SM]"
        ],
        "events": [
          [
            0,
            1,
            [
              "EPH-1/WDL-2/LS-3",
              "[MRP/IJ/SUP]",
              "[6417L/6014L/6509CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DECO",
              "[YCD]",
              "[6501CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "COI",
              "[RT]",
              "[6515CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "CTPS",
              "[SM]",
              "[6515CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1",
              "[MRP]",
              "[6406CR]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "CTPS #",
              "[SM]"
            ],
            false
          ]
        ]
      },
      "M": {
        "branch": "Comp",
        "raw_cells": [
          "EPH-2 | [DAA] | [6418L]",
          null,
          "CTPS | [SG] | [6402CR]",
          "Lunch",
          "DECO | [PK] | [6510CR]",
          "EPH | [DAA] | [6510CR]",
          "WDL-1/CTPS-2/LAUC-3 | [RT/SG/AMP] | [6012L/6014L/6504L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EPH-2",
              "[DAA]",
              "[6418L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "CTPS",
              "[SG]",
              "[6402CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "DECO",
              "[PK]",
              "[6510CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[DAA]",
              "[6510CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "WDL-1/CTPS-2/LAUC-3",
              "[RT/SG/AMP]",
              "[6012L/6014L/6504L]"
            ],
            false
          ]
        ]
      },
      "N": {
        "branch": "Comp-R",
        "raw_cells": [
          "WDL-2/CTPS-3 | [MR/AB] | [6109L/IOTL]",
          null,
          "WDL-1/DECO-2/LAUC-3 | [MR/SV/SSM] | [6109L/IOTL/6504L]",
          null,
          "Lunch",
          "DECO | [SV] | [6501CR]",
          "CTPS | [AB] | [6501CR]",
          "DECO-1 | [SV] | [IOTL]",
          null
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-2/CTPS-3",
              "[MR/AB]",
              "[6109L/IOTL]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "WDL-1/DECO-2/LAUC-3",
              "[MR/SV/SSM]",
              "[6109L/IOTL/6504L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DECO",
              "[SV]",
              "[6501CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "CTPS",
              "[AB]",
              "[6501CR]"
            ],
            false
          ],
          [
            7,
            8,
            [
              "DECO-1",
              "[SV]",
              "[IOTL]"
            ],
            false
          ]
        ]
      },
      "O": {
        "branch": "IT",
        "raw_cells": [
          "DELD | [RVT] | [6501CR]",
          "EPH | [ARK] | [6501CR]",
          "DEL-1/WDL-2/LAUC-3 | [RVT/SAT/GNT] | [5406L/5308L/6505L]",
          null,
          "Lunch",
          "LAUC | [LAS] | [6401CR]",
          "DM | [SAT] | [6401CR]",
          "EPH # | [ARK]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "DELD",
              "[RVT]",
              "[6501CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[ARK]",
              "[6501CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "DEL-1/WDL-2/LAUC-3",
              "[RVT/SAT/GNT]",
              "[5406L/5308L/6505L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "LAUC",
              "[LAS]",
              "[6401CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DM",
              "[SAT]",
              "[6401CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "EPH #",
              "[ARK]"
            ],
            false
          ]
        ]
      },
      "P": {
        "branch": "IT",
        "raw_cells": [
          "ENG-1/WDL-2/LS-3 | [JL/MK/MBK] | [6505L/5308L/6402CR]",
          null,
          "LAUC | [ANV] | [6405CR]",
          "Lunch",
          "DM | [JAM] | [6406CR]",
          "EPH | [ARK] | [6406CR]",
          "WDL-1/ENG-2/LAUC-3 | [MK/JL/ANV] | [6109L/6418L/6505L]",
          null,
          "Empowerment | Hour"
        ],
        "events": [
          [
            0,
            1,
            [
              "ENG-1/WDL-2/LS-3",
              "[JL/MK/MBK]",
              "[6505L/5308L/6402CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[ANV]",
              "[6405CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "DM",
              "[JAM]",
              "[6406CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[ARK]",
              "[6406CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "WDL-1/ENG-2/LAUC-3",
              "[MK/JL/ANV]",
              "[6109L/6418L/6505L]"
            ],
            false
          ],
          [
            8,
            8,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "Q": {
        "branch": "AI-ML",
        "raw_cells": [
          "",
          "EPH | [AAS] | [6405CR]",
          "ENG-1/EPH-2/LAUC-3 | [BSD/AAS/NGU] | [5305L/6418L/6503T]",
          null,
          "Lunch",
          "DECO | [JK] | [6302CR]",
          "LS-1 | [NGU] | [6409CR]",
          null,
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "EPH",
              "[AAS]",
              "[6405CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "ENG-1/EPH-2/LAUC-3",
              "[BSD/AAS/NGU]",
              "[5305L/6418L/6503T]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DECO",
              "[JK]",
              "[6302CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1",
              "[NGU]",
              "[6409CR]"
            ],
            false
          ]
        ]
      },
      "R": {
        "branch": "AI-ML",
        "raw_cells": [
          "DECO-1/PSCP 2 | [AAD/PP] | [5305L/5001L]",
          null,
          "DM | [SBB] | [6409CR]",
          "Lunch",
          "LAUC | [SSM] | [6409CR]",
          "COI | [BSD] | [6409CR]",
          "LAUC-1/EPH-2/LS-3 | [DBK/SKK/GM] | [9511L/6417L/6510CR]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "DECO-1/PSCP 2",
              "[AAD/PP]",
              "[5305L/5001L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DM",
              "[SBB]",
              "[6409CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "LAUC",
              "[SSM]",
              "[6409CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[BSD]",
              "[6409CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LAUC-1/EPH-2/LS-3",
              "[DBK/SKK/GM]",
              "[9511L/6417L/6510CR]"
            ],
            false
          ]
        ]
      }
    },
    "Friday": {
      "A": {
        "branch": "Mech",
        "raw_cells": [
          "LAUC | [RGT] | [6401CR]",
          "COI | [VAG] | [6401CR]",
          "ECH | [PPJ] | [6401CR]",
          "Lunch",
          "LAUC-1/LS-2/ECH-3 | [RGT/PPJ/RTJ] | [9101L/6408L/6407L]",
          null,
          "ENG-1/EG-2/LS-3 | [JL/AVS/RGT] | [6407L/9407DH/6515CR]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC",
              "[RGT]",
              "[6401CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "COI",
              "[VAG]",
              "[6401CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[PPJ]",
              "[6401CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LAUC-1/LS-2/ECH-3",
              "[RGT/PPJ/RTJ]",
              "[9101L/6408L/6407L]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ENG-1/EG-2/LS-3",
              "[JL/AVS/RGT]",
              "[6407L/9407DH/6515CR]"
            ],
            false
          ]
        ]
      },
      "B": {
        "branch": "Mech",
        "raw_cells": [
          "EG-1/ENG-2/LS-3 | [ADP/REG/NS] | [9407DH/6408L/6501CR]",
          null,
          "LS-1/FES-2/EG-3 | [GM/JAG/ADP] | [6418L/9511L/9407DH]",
          null,
          "Lunch",
          "BME | [GSW] | [6302CR]",
          "FES | [JAG] | [6302CR]",
          "Empowerment | Hour",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EG-1/ENG-2/LS-3",
              "[ADP/REG/NS]",
              "[9407DH/6408L/6501CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "LS-1/FES-2/EG-3",
              "[GM/JAG/ADP]",
              "[6418L/9511L/9407DH]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "BME",
              "[GSW]",
              "[6302CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "FES",
              "[JAG]",
              "[6302CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "C": {
        "branch": "Mech",
        "raw_cells": [
          "FES | [JAG] | [6402CR]",
          "ECH | [APK] | [6402CR]",
          "LAUC | [MSP] | [6402CR]",
          "Lunch",
          "EG-1/LAUC-2/FES-3 | [JDG/MSP/PPM] | [9407DH/6503T/9511L]",
          null,
          "COI | [VAG] | [6305CR]",
          "LAUC # | [MSP]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "FES",
              "[JAG]",
              "[6402CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[APK]",
              "[6402CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[MSP]",
              "[6402CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "EG-1/LAUC-2/FES-3",
              "[JDG/MSP/PPM]",
              "[9407DH/6503T/9511L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[VAG]",
              "[6305CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "LAUC #",
              "[MSP]"
            ],
            false
          ]
        ]
      },
      "D": {
        "branch": "E & TC",
        "raw_cells": [
          "LS-1/ECH-2/PPS-3 | [BSS/SKJ/SVP] | [6405CR/6407L/6506L]",
          null,
          "FEE | [SSS] | [6302CR]",
          "Lunch",
          "FEE-1/PPS-2/LAUC-3 | [SSS/SVP/LAS] | [6506L/6508L/6505L]",
          null,
          "PPS | [SVP] | [6509CR]",
          "PPS # | [SVP]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LS-1/ECH-2/PPS-3",
              "[BSS/SKJ/SVP]",
              "[6405CR/6407L/6506L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "FEE",
              "[SSS]",
              "[6302CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "FEE-1/PPS-2/LAUC-3",
              "[SSS/SVP/LAS]",
              "[6506L/6508L/6505L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "PPS",
              "[SVP]",
              "[6509CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "PPS #",
              "[SVP]"
            ],
            false
          ]
        ]
      },
      "E": {
        "branch": "E & TC",
        "raw_cells": [
          "",
          "",
          "FEE # | [KSP]",
          "FEE | [KSP] | [6401CR]",
          "Lunch",
          "ECH | [SKJ] | [6401CR]",
          "ECH-1/LS-2/FEE-3 | [SKJ/PRP/KSP] | [6408L/6406CR/6507L]",
          null,
          ""
        ],
        "events": [
          [
            2,
            2,
            [
              "FEE #",
              "[KSP]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "FEE",
              "[KSP]",
              "[6401CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECH",
              "[SKJ]",
              "[6401CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ECH-1/LS-2/FEE-3",
              "[SKJ/PRP/KSP]",
              "[6408L/6406CR/6507L]"
            ],
            false
          ]
        ]
      },
      "F": {
        "branch": "E & TC",
        "raw_cells": [
          "FEE # | [VVP]",
          "ECH | [FSB] | [6509CR]",
          "COI | [PRP] | [6509CR]",
          "Lunch",
          "PPS | [PNM] | [6509CR]",
          "FEE | [VVP] | [6509CR]",
          "ECH # | [FSB]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "FEE #",
              "[VVP]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECH",
              "[FSB]",
              "[6509CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "COI",
              "[PRP]",
              "[6509CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "PPS",
              "[PNM]",
              "[6509CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "FEE",
              "[VVP]",
              "[6509CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "ECH #",
              "[FSB]"
            ],
            false
          ]
        ]
      },
      "G": {
        "branch": "VLSI",
        "raw_cells": [
          "ECH | [FSB] | [6409CR]",
          "LAUC | [MSP] | [6409CR]",
          "PPS-1/FEE-2/ENG-3 | [VKH/VVP/REG] | [6508L/6506L/6505L]",
          null,
          "Lunch",
          "[COI | [SY] | [6409CR]",
          "FEE | [VVP] | [6409CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "ECH",
              "[FSB]",
              "[6409CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "LAUC",
              "[MSP]",
              "[6409CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "PPS-1/FEE-2/ENG-3",
              "[VKH/VVP/REG]",
              "[6508L/6506L/6505L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "[COI",
              "[SY]",
              "[6409CR]"
            ],
            true
          ],
          [
            6,
            6,
            [
              "FEE",
              "[VVP]",
              "[6409CR]"
            ],
            false
          ]
        ]
      },
      "H": {
        "branch": "Civil",
        "raw_cells": [
          "",
          "EM | [PVK] | [6510CR]",
          "ECH | [SSS] | [6510CR]",
          "Lunch",
          "ENG-1/LAUC-2/LS-3 | [SPG/NS/SSS] | [6418L/IOTL/6402CR]",
          null,
          "ECE | [TSK] | [6510CR]",
          "ECE # | [TSK]",
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "EM",
              "[PVK]",
              "[6510CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "ECH",
              "[SSS]",
              "[6510CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "ENG-1/LAUC-2/LS-3",
              "[SPG/NS/SSS]",
              "[6418L/IOTL/6402CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "ECE",
              "[TSK]",
              "[6510CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "ECE #",
              "[TSK]"
            ],
            false
          ]
        ]
      },
      "I": {
        "branch": "Civil RL",
        "raw_cells": [
          "Empowerment | Hour",
          "ECE # | [STM]",
          "LAUC # | [DBK]",
          "EM | [PVK] | [6501CR]",
          "Lunch",
          "ECE | [STM] | [6501CR]",
          "COI | [GM] | [6501CR]",
          "IKS | [SAS] | [6501CR]",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ],
          [
            1,
            1,
            [
              "ECE #",
              "[STM]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC #",
              "[DBK]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "EM",
              "[PVK]",
              "[6501CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "ECE",
              "[STM]",
              "[6501CR]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "COI",
              "[GM]",
              "[6501CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "IKS",
              "[SAS]",
              "[6501CR]"
            ],
            false
          ]
        ]
      },
      "J": {
        "branch": "Comp",
        "raw_cells": [
          "",
          "DECO | [TD] | [6302CR]",
          "CTPS-1/WDL-2/LAUC-3 | [TS/IJ/GNT] | [NEW-CC/IOTL/6503T]",
          null,
          "Lunch",
          "CTPS | [TS] | [6405CR]",
          "EPH-1/LS-3 | [SKK/BSS] | [6417L/6405CR]",
          null,
          ""
        ],
        "events": [
          [
            1,
            1,
            [
              "DECO",
              "[TD]",
              "[6302CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "CTPS-1/WDL-2/LAUC-3",
              "[TS/IJ/GNT]",
              "[NEW-CC/IOTL/6503T]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "CTPS",
              "[TS]",
              "[6405CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "EPH-1/LS-3",
              "[SKK/BSS]",
              "[6417L/6405CR]"
            ],
            false
          ]
        ]
      },
      "K": {
        "branch": "Comp",
        "raw_cells": [
          "LAUC # | [SZB]",
          "EPH | [MRP] | [6406CR]",
          "LAUC | [SZB] | [6406CR]",
          "Lunch",
          "DECO-1/LAUC-2/WDL-3 | [TD/SZB/RS] | [5308L/6517L/5401L]",
          null,
          "DECO | [YCD] | [6502CR]",
          "",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[SZB]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[MRP]",
              "[6406CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[SZB]",
              "[6406CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "DECO-1/LAUC-2/WDL-3",
              "[TD/SZB/RS]",
              "[5308L/6517L/5401L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DECO",
              "[YCD]",
              "[6502CR]"
            ],
            false
          ]
        ]
      },
      "L": {
        "branch": "Comp",
        "raw_cells": [
          "WDL-2/CTPS-3 | [IJ/SG] | [NEW_CC/IOTL]",
          null,
          "EPH | [MRP] | [6515CR]",
          "Lunch",
          "DECO | [YCD] | [6515CR]",
          "COI | [RT] | [6515CR]",
          "ENG-1/LAUC-3 | [SPG/SUP] | [6505L/6503T]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-2/CTPS-3",
              "[IJ/SG]",
              "[NEW_CC/IOTL]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "EPH",
              "[MRP]",
              "[6515CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "DECO",
              "[YCD]",
              "[6515CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "COI",
              "[RT]",
              "[6515CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ENG-1/LAUC-3",
              "[SPG/SUP]",
              "[6505L/6503T]"
            ],
            false
          ]
        ]
      },
      "M": {
        "branch": "Comp",
        "raw_cells": [
          "LAUC-1/DECO-2/WDL-3 | [AMP/YCD/RT] | [6503T/5308L/5401L]",
          null,
          "COI | [RT] | [6405CR]",
          "Lunch",
          "EPH | [DAA] | [6510CR]",
          "CTPS | [SG] | [6510CR]",
          "LS-1/WDL-2/CTPS-3 | [DAA/RT/SG] | [6402CR/NEW-CC3/5401L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LAUC-1/DECO-2/WDL-3",
              "[AMP/YCD/RT]",
              "[6503T/5308L/5401L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "COI",
              "[RT]",
              "[6405CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "EPH",
              "[DAA]",
              "[6510CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "CTPS",
              "[SG]",
              "[6510CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1/WDL-2/CTPS-3",
              "[DAA/RT/SG]",
              "[6402CR/NEW-CC3/5401L]"
            ],
            false
          ]
        ]
      },
      "N": {
        "branch": "Comp-R",
        "raw_cells": [
          "LAUC # | [SSM]",
          "EPH | [MBK] | [6502CR]",
          "DECO | [SV] | [6502CR]",
          "Lunch",
          "CTPS | [AB] | [6502CR]",
          "CTPS # | [AB]",
          "DECO # | [SV]",
          "Empowerment | Hour",
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "LAUC #",
              "[SSM]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "EPH",
              "[MBK]",
              "[6502CR]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "DECO",
              "[SV]",
              "[6502CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            4,
            [
              "CTPS",
              "[AB]",
              "[6502CR]"
            ],
            false
          ],
          [
            5,
            5,
            [
              "CTPS #",
              "[AB]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DECO #",
              "[SV]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "Empowerment",
              "Hour"
            ],
            false
          ]
        ]
      },
      "O": {
        "branch": "IT",
        "raw_cells": [
          "WDL-1/LAUC-2/DEL-3 | [SAT/GNT/RVT] | [5309L/6504L/5406L]",
          null,
          "EPH | [ARK] | [6501CR]",
          "Lunch",
          "LAUC-1/DEL-2/EPH-3 | [AMP/RVT/ARK] | [6504L/5406L/6417L]",
          null,
          "DELD | [RVT] | [6304CR]",
          "LAUC # | [LAS]",
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "WDL-1/LAUC-2/DEL-3",
              "[SAT/GNT/RVT]",
              "[5309L/6504L/5406L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "EPH",
              "[ARK]",
              "[6501CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "Lunch"
            ],
            false
          ],
          [
            4,
            5,
            [
              "LAUC-1/DEL-2/EPH-3",
              "[AMP/RVT/ARK]",
              "[6504L/5406L/6417L]"
            ],
            false
          ],
          [
            6,
            6,
            [
              "DELD",
              "[RVT]",
              "[6304CR]"
            ],
            false
          ],
          [
            7,
            7,
            [
              "LAUC #",
              "[LAS]"
            ],
            false
          ]
        ]
      },
      "P": {
        "branch": "IT",
        "raw_cells": [
          "EPH | [ARK] | [6515CR]",
          "COI | [SY] | [6515CR]",
          "WDL-1/EPH-2/DEL-3 | [MK/MBK/SSD] | [5310L/6417L/5406L]",
          null,
          "Lunch",
          "DELD | [SSD] | [6502CR]",
          "LAUC-1/DEL-2/WDL-3 | [ANV/SSD/MK] | [6504L/5406L/5402L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            0,
            [
              "EPH",
              "[ARK]",
              "[6515CR]"
            ],
            false
          ],
          [
            1,
            1,
            [
              "COI",
              "[SY]",
              "[6515CR]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "WDL-1/EPH-2/DEL-3",
              "[MK/MBK/SSD]",
              "[5310L/6417L/5406L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DELD",
              "[SSD]",
              "[6502CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LAUC-1/DEL-2/WDL-3",
              "[ANV/SSD/MK]",
              "[6504L/5406L/5402L]"
            ],
            false
          ]
        ]
      },
      "Q": {
        "branch": "AI-ML",
        "raw_cells": [
          "LAUC-1/PSCP-2/EPH-3 | [NGU/AAD/AAS] | [6505L/5305L/6418L]",
          null,
          "LAUC | [NGU] | [6409CR]",
          "DM | [PJ] | [6409CR]",
          "Lunch",
          "EPH | [AAS] | [6416CR]",
          "ENG-2/PSCP 3 | [BSD/PJ] | [6418L/5305L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "LAUC-1/PSCP-2/EPH-3",
              "[NGU/AAD/AAS]",
              "[6505L/5305L/6418L]"
            ],
            false
          ],
          [
            2,
            2,
            [
              "LAUC",
              "[NGU]",
              "[6409CR]"
            ],
            false
          ],
          [
            3,
            3,
            [
              "DM",
              "[PJ]",
              "[6409CR]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "EPH",
              "[AAS]",
              "[6416CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "ENG-2/PSCP 3",
              "[BSD/PJ]",
              "[6418L/5305L]"
            ],
            false
          ]
        ]
      },
      "R": {
        "branch": "AI-ML",
        "raw_cells": [
          "EPH-3 | [SKK] | [6417L]",
          null,
          "PSCP-1/DECO-2/LAUC-3 | [PP/AAD/ANV] | [5305L/5302L/6504L]",
          null,
          "Lunch",
          "DECO | [JK] | [6406CR]",
          "LS-1/LAUC-2/DECO-3 | [AAS/DBK/AAD] | [6401CR/IOTL/6517L]",
          null,
          ""
        ],
        "events": [
          [
            0,
            1,
            [
              "EPH-3",
              "[SKK]",
              "[6417L]"
            ],
            false
          ],
          [
            2,
            3,
            [
              "PSCP-1/DECO-2/LAUC-3",
              "[PP/AAD/ANV]",
              "[5305L/5302L/6504L]"
            ],
            false
          ],
          [
            4,
            4,
            [
              "Lunch"
            ],
            false
          ],
          [
            5,
            5,
            [
              "DECO",
              "[JK]",
              "[6406CR]"
            ],
            false
          ],
          [
            6,
            7,
            [
              "LS-1/LAUC-2/DECO-3",
              "[AAS/DBK/AAD]",
              "[6401CR/IOTL/6517L]"
            ],
            false
          ]
        ]
      }
    }
  }
};
