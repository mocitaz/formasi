import wilayahJson from "@/data/wilayah.json";

type WilayahJson = {
  provinsi: { nama: string; regional: string }[];
  kabkota: Record<string, string>;
  alias: Record<string, string>;
};

const WILAYAH = wilayahJson as unknown as WilayahJson;

/**
 * Nama kab/kota satu kata yang terlalu generik atau ambigu lintas provinsi
 * sehingga TIDAK BOLEH dicocokkan tanpa awalan "KAB." / "KOTA".
 * Contoh: "BANJAR" ada di Jawa Barat (Kota Banjar) dan Kalimantan Selatan (Kab. Banjar);
 * "METRO" muncul di "POLDA METRO JAYA" (DKI Jakarta) dan Kota Metro (Lampung).
 */
const AMBIGUOUS_BARE_TOWNS = new Set([
  "BATU",
  "BANJAR",
  "METRO",
  "AGAM",
  "LAUT",
  "BARU",
  "TIMUR",
  "BARAT",
  "UTARA",
  "SELATAN",
  "TENGAH",
  "JAYA",
  "RAYA",
  "AGUNG",
  "BINTANG",
  "SERANG",
  "PATI",
  "KOTA",
  "KAB",
  "KABUPATEN",
  "PROV",
  "PROVINSI",
  "POSO",
  "SIAK",
  "KAUR",
  "BUOL",
  "MUNA",
  "ALOR",
  "BELU",
  "BIMA",
  "ENDE",
  "GOWA",
  "BONE",
  "WAJO",
  "LUWU",
  "SIGI",
  "TEBO",
  "TOBA",
  "KARO",
  "NIAS",
  "BURU",
  "TIMOR",
  "SUMBA",
  "FLORES",
  "PASER",
  "KUTAI",
  "BERAU",
  "BADUNG",
]);

/**
 * Tambahan peta kab/kota, kecamatan/pelabuhan terkenal, PTN/UIN/Politeknik,
 * dan RS vertikal yang terverifikasi 1-to-1 ke satu provinsi.
 * Semua kunci dalam HURUF BESAR, tanpa tanda baca berlebih.
 */
const EXTRA_PHRASES: Record<string, string> = {
  // Variasi ejaan & singkatan provinsi resmi
  "SUMATRA UTARA": "Sumatera Utara",
  "SUMATRA BARAT": "Sumatera Barat",
  "SUMATRA SELATAN": "Sumatera Selatan",
  "BANGKA BELITUNG": "Kepulauan Bangka Belitung",
  "D I YOGYAKARTA": "DI Yogyakarta",
  "DAERAH ISTIMEWA YOGYAKARTA": "DI Yogyakarta",
  "DKI JAKARTA": "DKI Jakarta",
  "KEP RIAU": "Kepulauan Riau",
  "KEP BANGKA BELITUNG": "Kepulauan Bangka Belitung",
  JABAR: "Jawa Barat",
  JATENG: "Jawa Tengah",
  JATIM: "Jawa Timur",
  SUMUT: "Sumatera Utara",
  SUMBAR: "Sumatera Barat",
  SUMSEL: "Sumatera Selatan",
  KEPRI: "Kepulauan Riau",
  BABEL: "Kepulauan Bangka Belitung",
  KALBAR: "Kalimantan Barat",
  KALTENG: "Kalimantan Tengah",
  KALSEL: "Kalimantan Selatan",
  KALTIM: "Kalimantan Timur",
  KALTARA: "Kalimantan Utara",
  SULUT: "Sulawesi Utara",
  SULTENG: "Sulawesi Tengah",
  SULSEL: "Sulawesi Selatan",
  SULTRA: "Sulawesi Tenggara",
  SULBAR: "Sulawesi Barat",
  MALUT: "Maluku Utara",
  NTB: "Nusa Tenggara Barat",
  NTT: "Nusa Tenggara Timur",

  // Kabupaten / Kota tambahan di luar wilayah.json
  "ACEH TIMUR": "Aceh",
  "ACEH TENGAH": "Aceh",
  "ACEH BARAT": "Aceh",
  "ACEH BARAT DAYA": "Aceh",
  "ACEH UTARA": "Aceh",
  "ACEH TENGGARA": "Aceh",
  "ACEH TAMIANG": "Aceh",
  "ACEH JAYA": "Aceh",
  "GAYO LUES": "Aceh",
  "BENER MERIAH": "Aceh",
  SIMEULUE: "Aceh",
  PIDIE: "Aceh",
  SABANG: "Aceh",
  LANGSA: "Aceh",
  LAMPULO: "Aceh",

  "MANDAILING NATAL": "Sumatera Utara",
  "TAPANULI UTARA": "Sumatera Utara",
  "TAPANULI TENGAH": "Sumatera Utara",
  "LABUHANBATU UTARA": "Sumatera Utara",
  "LABUHANBATU SELATAN": "Sumatera Utara",
  LABUHANBATU: "Sumatera Utara",
  ASAHAN: "Sumatera Utara",
  SIMALUNGUN: "Sumatera Utara",
  DAIRI: "Sumatera Utara",
  LANGKAT: "Sumatera Utara",
  "HUMBANG HASUNDUTAN": "Sumatera Utara",
  "PAKPAK BHARAT": "Sumatera Utara",
  SAMOSIR: "Sumatera Utara",
  "BATU BARA": "Sumatera Utara",
  "PADANG LAWAS": "Sumatera Utara",
  "PADANG LAWAS UTARA": "Sumatera Utara",
  "PADANG SIDIMPUAN": "Sumatera Utara",
  PADANGSIDIMPUAN: "Sumatera Utara",
  "NIAS BARAT": "Sumatera Utara",
  "NIAS UTARA": "Sumatera Utara",
  "NIAS SELATAN": "Sumatera Utara",
  SIBOLGA: "Sumatera Utara",
  TANJUNGBALAI: "Sumatera Utara",
  "TANJUNG BALAI": "Sumatera Utara",
  PEMATANGSIANTAR: "Sumatera Utara",
  "PEMATANG SIANTAR": "Sumatera Utara",
  BINJAI: "Sumatera Utara",
  GUNUNGSITOLI: "Sumatera Utara",
  "GUNUNG SITOLI": "Sumatera Utara",

  "PESISIR SELATAN": "Sumatera Barat",
  SIJUNJUNG: "Sumatera Barat",
  "TANAH DATAR": "Sumatera Barat",
  "PADANG PARIAMAN": "Sumatera Barat",
  "LIMA PULUH KOTA": "Sumatera Barat",
  PASAMAN: "Sumatera Barat",
  "PASAMAN BARAT": "Sumatera Barat",
  "KEPULAUAN MENTAWAI": "Sumatera Barat",
  "SOLOK SELATAN": "Sumatera Barat",
  BUKITTINGGI: "Sumatera Barat",
  SAWAHLUNTO: "Sumatera Barat",
  "PADANG PANJANG": "Sumatera Barat",
  PADANGPANJANG: "Sumatera Barat",
  PAYAKUMBUH: "Sumatera Barat",
  PARIAMAN: "Sumatera Barat",

  "INDRAGIRI HULU": "Riau",
  "INDRAGIRI HILIR": "Riau",
  PELALAWAN: "Riau",
  KAMPAR: "Riau",
  "ROKAN HULU": "Riau",
  BENGKALIS: "Riau",
  "KEPULAUAN MERANTI": "Riau",
  DUMAI: "Riau",

  BINTAN: "Kepulauan Riau",
  KARIMUN: "Kepulauan Riau",
  LINGGA: "Kepulauan Riau",
  "TANJUNG PINANG": "Kepulauan Riau",

  KERINCI: "Jambi",
  MERANGIN: "Jambi",
  SAROLANGUN: "Jambi",
  BATANGHARI: "Jambi",
  "MUARO JAMBI": "Jambi",
  "TANJUNG JABUNG BARAT": "Jambi",
  BUNGO: "Jambi",
  "SUNGAI PENUH": "Jambi",

  "MUARA ENIM": "Sumatera Selatan",
  LAHAT: "Sumatera Selatan",
  "MUSI RAWAS": "Sumatera Selatan",
  "MUSI RAWAS UTARA": "Sumatera Selatan",
  "MUSI BANYUASIN": "Sumatera Selatan",
  BANYUASIN: "Sumatera Selatan",
  "PAGAR ALAM": "Sumatera Selatan",
  LUBUKLINGGAU: "Sumatera Selatan",
  "LUBUK LINGGAU": "Sumatera Selatan",
  PRABUMULIH: "Sumatera Selatan",
  "PENUKAL ABAB LEMATANG ILIR": "Sumatera Selatan",

  "BANGKA BARAT": "Kepulauan Bangka Belitung",
  "BANGKA TENGAH": "Kepulauan Bangka Belitung",
  "BANGKA SELATAN": "Kepulauan Bangka Belitung",
  "BELITUNG TIMUR": "Kepulauan Bangka Belitung",
  BELITUNG: "Kepulauan Bangka Belitung",
  "PANGKAL PINANG": "Kepulauan Bangka Belitung",

  "BENGKULU SELATAN": "Bengkulu",
  "REJANG LEBONG": "Bengkulu",
  "BENGKULU UTARA": "Bengkulu",
  SELUMA: "Bengkulu",
  MUKOMUKO: "Bengkulu",
  LEBONG: "Bengkulu",
  KEPAHIANG: "Bengkulu",
  "BENGKULU TENGAH": "Bengkulu",

  TANGGAMUS: "Lampung",
  "LAMPUNG TENGAH": "Lampung",
  "LAMPUNG UTARA": "Lampung",
  "LAMPUNG BARAT": "Lampung",
  "WAY KANAN": "Lampung",
  "TULANG BAWANG": "Lampung",
  "TULANG BAWANG BARAT": "Lampung",
  PESAWARAN: "Lampung",
  PRINGSEWU: "Lampung",
  MESUJI: "Lampung",
  "PESISIR BARAT": "Lampung",
  "KOTA METRO": "Lampung",

  "KEPULAUAN SERIBU": "DKI Jakarta",

  KARAWANG: "Jawa Barat",
  SUBANG: "Jawa Barat",
  PURWAKARTA: "Jawa Barat",
  CIAMIS: "Jawa Barat",
  CIANJUR: "Jawa Barat",
  PANGANDARAN: "Jawa Barat",
  "KOTA BANJAR": "Jawa Barat",
  CISARUA: "Jawa Barat",

  KUDUS: "Jawa Tengah",
  SALATIGA: "Jawa Tengah",
  PEKALONGAN: "Jawa Tengah",
  PURWOKERTO: "Jawa Tengah",
  SOLO: "Jawa Tengah",
  BOYOLALI: "Jawa Tengah",
  DEMAK: "Jawa Tengah",
  GROBOGAN: "Jawa Tengah",
  KARANGANYAR: "Jawa Tengah",
  KENDAL: "Jawa Tengah",
  KLATEN: "Jawa Tengah",
  PEMALANG: "Jawa Tengah",
  PURBALINGGA: "Jawa Tengah",
  PURWOREJO: "Jawa Tengah",
  TEGAL: "Jawa Tengah",
  WONOGIRI: "Jawa Tengah",
  "KAB BATANG": "Jawa Tengah",
  "KABUPATEN BATANG": "Jawa Tengah",
  "KPPG KELAS II BATANG": "Jawa Tengah",
  "KAB PATI": "Jawa Tengah",
  "KABUPATEN PATI": "Jawa Tengah",
  "BATANG GADIS": "Sumatera Utara",
  "TELUK BATANG": "Kalimantan Barat",

  "GUNUNG KIDUL": "DI Yogyakarta",
  GUNUNGKIDUL: "DI Yogyakarta",

  TULUNGAGUNG: "Jawa Timur",
  SIDOARJO: "Jawa Timur",
  MAGETAN: "Jawa Timur",
  SITUBONDO: "Jawa Timur",
  BONDOWOSO: "Jawa Timur",
  LUMAJANG: "Jawa Timur",
  BLITAR: "Jawa Timur",
  SINGOSARI: "Jawa Timur",
  MADURA: "Jawa Timur",
  "KOTA BATU": "Jawa Timur",

  "KOTA SERANG": "Banten",
  "KAB SERANG": "Banten",
  "KABUPATEN SERANG": "Banten",
  SITANALA: "Banten",

  BULELENG: "Bali",
  GIANYAR: "Bali",
  JEMBRANA: "Bali",
  KARANGASEM: "Bali",
  KLUNGKUNG: "Bali",
  BANGLI: "Bali",
  BENOA: "Bali",
  SINGARAJA: "Bali",

  "LOMBOK TENGAH": "Nusa Tenggara Barat",
  "SUMBAWA BARAT": "Nusa Tenggara Barat",
  DOMPU: "Nusa Tenggara Barat",
  "KOTA BIMA": "Nusa Tenggara Barat",
  "KAB BIMA": "Nusa Tenggara Barat",
  "KABUPATEN BIMA": "Nusa Tenggara Barat",

  "SABU RAIJUA": "Nusa Tenggara Timur",
  "FLORES TIMUR": "Nusa Tenggara Timur",
  MANGGARAI: "Nusa Tenggara Timur",
  "MANGGARAI BARAT": "Nusa Tenggara Timur",
  "MANGGARAI TIMUR": "Nusa Tenggara Timur",
  SIKKA: "Nusa Tenggara Timur",
  "SUMBA TIMUR": "Nusa Tenggara Timur",
  "SUMBA BARAT": "Nusa Tenggara Timur",
  "SUMBA BARAT DAYA": "Nusa Tenggara Timur",
  "SUMBA TENGAH": "Nusa Tenggara Timur",
  "TIMOR TENGAH SELATAN": "Nusa Tenggara Timur",
  "TIMOR TENGAH UTARA": "Nusa Tenggara Timur",
  "ROTE NDAO": "Nusa Tenggara Timur",
  LEMBATA: "Nusa Tenggara Timur",
  NGADA: "Nusa Tenggara Timur",
  NAGEKEO: "Nusa Tenggara Timur",
  MALAKA: "Nusa Tenggara Timur",
  MAUMERE: "Nusa Tenggara Timur",
  "LABUAN BAJO": "Nusa Tenggara Timur",
  BORONG: "Nusa Tenggara Timur",

  SAMBAS: "Kalimantan Barat",
  MEMPAWAH: "Kalimantan Barat",
  SANGGAU: "Kalimantan Barat",
  SINTANG: "Kalimantan Barat",
  "KAPUAS HULU": "Kalimantan Barat",
  BENGKAYANG: "Kalimantan Barat",
  LANDAK: "Kalimantan Barat",
  SEKADAU: "Kalimantan Barat",
  MELAWI: "Kalimantan Barat",
  "KAYONG UTARA": "Kalimantan Barat",
  "KUBU RAYA": "Kalimantan Barat",

  "KOTAWARINGIN BARAT": "Kalimantan Tengah",
  PALANGKARAYA: "Kalimantan Tengah",
  "BARITO SELATAN": "Kalimantan Tengah",
  "BARITO UTARA": "Kalimantan Tengah",
  "BARITO TIMUR": "Kalimantan Tengah",
  SERUYAN: "Kalimantan Tengah",
  SUKAMARA: "Kalimantan Tengah",
  LAMANDAU: "Kalimantan Tengah",
  "PULANG PISAU": "Kalimantan Tengah",
  "MURUNG RAYA": "Kalimantan Tengah",
  "KAB KAPUAS": "Kalimantan Tengah",
  "KABUPATEN KAPUAS": "Kalimantan Tengah",

  "TANAH LAUT": "Kalimantan Selatan",
  KOTABARU: "Kalimantan Selatan",
  TAPIN: "Kalimantan Selatan",
  "HULU SUNGAI SELATAN": "Kalimantan Selatan",
  "HULU SUNGAI TENGAH": "Kalimantan Selatan",
  "HULU SUNGAI UTARA": "Kalimantan Selatan",
  TABALONG: "Kalimantan Selatan",
  BALANGAN: "Kalimantan Selatan",
  "KAB BANJAR": "Kalimantan Selatan",
  "KABUPATEN BANJAR": "Kalimantan Selatan",

  "KUTAI KARTANEGARA": "Kalimantan Timur",
  "KUTAI BARAT": "Kalimantan Timur",
  "KUTAI TIMUR": "Kalimantan Timur",
  "PENAJAM PASER UTARA": "Kalimantan Timur",
  "MAHAKAM ULU": "Kalimantan Timur",
  BONTANG: "Kalimantan Timur",

  BULUNGAN: "Kalimantan Utara",
  MALINAU: "Kalimantan Utara",
  NUNUKAN: "Kalimantan Utara",
  "TANA TIDUNG": "Kalimantan Utara",

  BITUNG: "Sulawesi Utara",
  TOMOHON: "Sulawesi Utara",
  KOTAMOBAGU: "Sulawesi Utara",
  "MINAHASA UTARA": "Sulawesi Utara",
  "MINAHASA SELATAN": "Sulawesi Utara",
  "MINAHASA TENGGARA": "Sulawesi Utara",
  "KEPULAUAN SANGIHE": "Sulawesi Utara",
  "KEPULAUAN TALAUD": "Sulawesi Utara",
  "BOLAANG MONGONDOW": "Sulawesi Utara",
  "BOLAANG MONGONDOW UTARA": "Sulawesi Utara",
  "BOLAANG MONGONDOW SELATAN": "Sulawesi Utara",
  "BOLAANG MONGONDOW TIMUR": "Sulawesi Utara",
  TAHUNA: "Sulawesi Utara",

  "BONE BOLANGO": "Gorontalo",
  PAHUWATO: "Gorontalo",
  POHUWATO: "Gorontalo",
  "GORONTALO UTARA": "Gorontalo",

  BANGGAI: "Sulawesi Tengah",
  "BANGGAI KEPULAUAN": "Sulawesi Tengah",
  "BANGGAI LAUT": "Sulawesi Tengah",
  DONGGALA: "Sulawesi Tengah",
  TOLITOLI: "Sulawesi Tengah",
  "TOLI TOLI": "Sulawesi Tengah",
  MOROWALI: "Sulawesi Tengah",
  "MOROWALI UTARA": "Sulawesi Tengah",
  "PARIGI MOUTONG": "Sulawesi Tengah",

  MAMASA: "Sulawesi Barat",
  MAJENE: "Sulawesi Barat",
  PASANGKAYU: "Sulawesi Barat",
  "MAMUJU TENGAH": "Sulawesi Barat",

  PAREPARE: "Sulawesi Selatan",
  "PARE PARE": "Sulawesi Selatan",
  PALOPO: "Sulawesi Selatan",
  BULUKUMBA: "Sulawesi Selatan",
  BANTAENG: "Sulawesi Selatan",
  JENEPONTO: "Sulawesi Selatan",
  MAROS: "Sulawesi Selatan",
  PINRANG: "Sulawesi Selatan",
  ENREKANG: "Sulawesi Selatan",
  "LUWU TIMUR": "Sulawesi Selatan",
  "TORAJA UTARA": "Sulawesi Selatan",
  "KEPULAUAN SELAYAR": "Sulawesi Selatan",

  KOLAKA: "Sulawesi Tenggara",
  "KOLAKA TIMUR": "Sulawesi Tenggara",
  "KOLAKA UTARA": "Sulawesi Tenggara",
  KONAWE: "Sulawesi Tenggara",
  "KONAWE SELATAN": "Sulawesi Tenggara",
  "KONAWE UTARA": "Sulawesi Tenggara",
  "KONAWE KEPULAUAN": "Sulawesi Tenggara",
  "MUNA BARAT": "Sulawesi Tenggara",
  "BUTON UTARA": "Sulawesi Tenggara",
  "BUTON SELATAN": "Sulawesi Tenggara",
  WAKATOBI: "Sulawesi Tenggara",
  BOMBANA: "Sulawesi Tenggara",
  BAUBAU: "Sulawesi Tenggara",
  "BAU BAU": "Sulawesi Tenggara",

  "MALUKU TENGGARA": "Maluku",
  "KEPULAUAN TANIMBAR": "Maluku",
  "BURU SELATAN": "Maluku",
  "SERAM BAGIAN BARAT": "Maluku",
  "SERAM BAGIAN TIMUR": "Maluku",
  "KEPULAUAN ARU": "Maluku",
  "MALUKU BARAT DAYA": "Maluku",
  TIAKUR: "Maluku",

  "HALMAHERA TENGAH": "Maluku Utara",
  "HALMAHERA SELATAN": "Maluku Utara",
  "HALMAHERA TIMUR": "Maluku Utara",
  "KEPULAUAN SULA": "Maluku Utara",
  "PULAU MOROTAI": "Maluku Utara",
  "PULAU TALIABU": "Maluku Utara",
  MABA: "Maluku Utara",

  BIAK: "Papua",
  KEEROM: "Papua",
  WAROPEN: "Papua",
  SUPIORI: "Papua",
  "MAMBERAMO RAYA": "Papua",
  "KEPULAUAN YAPEN": "Papua",

  FAKFAK: "Papua Barat",
  KAIMANA: "Papua Barat",
  "TELUK BINTUNI": "Papua Barat",
  "TELUK WONDAMA": "Papua Barat",
  "PEGUNUNGAN ARFAK": "Papua Barat",
  "MANOKWARI SELATAN": "Papua Barat",

  MAYBRAT: "Papua Barat Daya",
  TAMBRAUW: "Papua Barat Daya",
  "SORONG SELATAN": "Papua Barat Daya",
  "RAJA AMPAT": "Papua Barat Daya",
  SORONG: "Papua Barat Daya",

  "BOVEN DIGOEL": "Papua Selatan",
  MAPPI: "Papua Selatan",
  ASMAT: "Papua Selatan",

  DOGIYAI: "Papua Tengah",
  PANIAI: "Papua Tengah",
  "PUNCAK JAYA": "Papua Tengah",
  "INTAN JAYA": "Papua Tengah",
  DEIYAI: "Papua Tengah",

  "PEGUNUNGAN BINTANG": "Papua Pegunungan",
  YAHUKIMO: "Papua Pegunungan",
  TOLIKARA: "Papua Pegunungan",
  "LANNY JAYA": "Papua Pegunungan",
  NDUGA: "Papua Pegunungan",
  YALIMO: "Papua Pegunungan",
  "MAMBERAMO TENGAH": "Papua Pegunungan",

  // PTN / Institut / UIN / Politeknik terverifikasi (yang namanya tidak memuat kota)
  "UNIVERSITAS HASANUDDIN": "Sulawesi Selatan",
  "UNIVERSITAS GADJAH MADA": "DI Yogyakarta",
  "UNIVERSITAS BRAWIJAYA": "Jawa Timur",
  "UNIVERSITAS AIRLANGGA": "Jawa Timur",
  "UNIVERSITAS DIPONEGORO": "Jawa Tengah",
  "UNIVERSITAS PADJADJARAN": "Jawa Barat",
  "UNIVERSITAS SEBELAS MARET": "Jawa Tengah",
  "UNIVERSITAS UDAYANA": "Bali",
  "UNIVERSITAS ANDALAS": "Sumatera Barat",
  "INSTITUT TEKNOLOGI SUMATERA": "Lampung",
  "UNIVERSITAS TADULAKO": "Sulawesi Tengah",
  "UNIVERSITAS TEUKU UMAR": "Aceh",
  "UNIVERSITAS TANJUNGPURA": "Kalimantan Barat",
  "UNIVERSITAS SULTAN AGENG TIRTAYASA": "Banten",
  "UNIVERSITAS SYIAH KUALA": "Aceh",
  "UNIVERSITAS LAMBUNG MANGKURAT": "Kalimantan Selatan",
  "UNIVERSITAS MULAWARMAN": "Kalimantan Timur",
  "UNIVERSITAS SAM RATULANGI": "Sulawesi Utara",
  "UNIVERSITAS PATTIMURA": "Maluku",
  "UNIVERSITAS CENDERAWASIH": "Papua",
  "UNIVERSITAS SRIWIJAYA": "Sumatera Selatan",
  "UNIVERSITAS JENDERAL SOEDIRMAN": "Jawa Tengah",
  "UNIVERSITAS HALU OLEO": "Sulawesi Tenggara",
  "UNIVERSITAS KHAIRUN": "Maluku Utara",
  "UNIVERSITAS MUSAMUS": "Papua Selatan",
  "UNIVERSITAS NUSA CENDANA": "Nusa Tenggara Timur",
  "UNIVERSITAS PENDIDIKAN GANESHA": "Bali",
  "UNIVERSITAS PENDIDIKAN INDONESIA": "Jawa Barat",
  "UNIVERSITAS SILIWANGI": "Jawa Barat",
  "UNIVERSITAS TIDAR": "Jawa Tengah",
  "UNIVERSITAS MALIKUSSALEH": "Aceh",
  "UNIVERSITAS SAMUDRA": "Aceh",
  "UNIVERSITAS MARITIM RAJA ALI HAJI": "Kepulauan Riau",
  "UNIVERSITAS TRUNOJOYO": "Jawa Timur",
  "UNIVERSITAS TIMOR": "Nusa Tenggara Timur",
  "UNIVERSITAS PAPUA": "Papua Barat",
  "INSTITUT TEKNOLOGI SEPULUH NOPEMBER": "Jawa Timur",
  "UNIVERSITAS INDONESIA": "Jawa Barat",
  "UNIVERSITAS TERBUKA": "Banten",

  // RS Vertikal Kemenkes terverifikasi (yang namanya tidak memuat kota)
  "WAHIDIN SUDIROHUSODO": "Sulawesi Selatan",
  "DR KARIADI": "Jawa Tengah",
  "DR SARDJITO": "DI Yogyakarta",
  "DR HASAN SADIKIN": "Jawa Barat",
  "CIPTO MANGUNKUSUMO": "DKI Jakarta",
  "RSUP FATMAWATI": "DKI Jakarta",
  "RSUP PERSAHABATAN": "DKI Jakarta",
  "KANKER DHARMAIS": "DKI Jakarta",
  "HARAPAN KITA": "DKI Jakarta",
  "SULIANTI SAROSO": "DKI Jakarta",
  "PUSAT OTAK NASIONAL": "DKI Jakarta",
  "H ADAM MALIK": "Sumatera Utara",
  "DR M DJAMIL": "Sumatera Barat",
  "DR MOHAMMAD HOESIN": "Sumatera Selatan",
  "I G N G NGOERAH": "Bali",
  "DR R D KANDOU": "Sulawesi Utara",
  "JOHANNES LEIMENA": "Maluku",
  "TADJUDDIN CHALID": "Sulawesi Selatan",
  "RIVAI ABDULLAH": "Sumatera Selatan",
  "DR R SOEHARSO": "Jawa Tengah",
  "DR H A ROTINSULU": "Jawa Barat",
  "GOENAWAN PARTOWIDIGDO": "Jawa Barat",
  "ARIO WIRAWAN": "Jawa Tengah",
  "DR SOEROJO": "Jawa Tengah",
  "RADJIMAN WEDIODININGRAT": "Jawa Timur",
  "SOEHARTO HEERDJAN": "DKI Jakarta",
  "MARZOEKI MAHDI": "Jawa Barat",
  "MATA CICENDO": "Jawa Barat",
};

function tokenizeUpper(text: string): string[] {
  return text
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function buildPhraseMap(): { map: Map<string, string>; firstTokens: Set<string>; maxLen: number } {
  const map = new Map<string, string>();
  const firstTokens = new Set<string>();
  let maxLen = 1;
  const add = (rawKey: string, prov: string) => {
    const tokens = tokenizeUpper(rawKey);
    if (!tokens.length) return;
    const key = tokens.join(" ");
    if (!map.has(key)) map.set(key, prov);
    firstTokens.add(tokens[0]);
    if (tokens.length > maxLen) maxLen = tokens.length;
  };

  // 1. Nama resmi 38 provinsi (prioritas tertinggi)
  for (const p of WILAYAH.provinsi) add(p.nama, p.nama);

  // 2. Alias dari wilayah.json (POLDA JABAR, JAKARTA, YOGYAKARTA, dll.)
  for (const [k, v] of Object.entries(WILAYAH.alias)) add(k, v);

  // 3. Kab/Kota dari wilayah.json (baik dengan awalan KAB/KOTA maupun nama kota tak ambigu)
  for (const [k, v] of Object.entries(WILAYAH.kabkota)) {
    add(k, v);
    const bare = k.replace(/^(KAB\.|KABUPATEN|KOTA|PROV\.)\s+/i, "").trim();
    const bareTokens = tokenizeUpper(bare);
    if (bareTokens.length > 1 || (bareTokens.length === 1 && !AMBIGUOUS_BARE_TOWNS.has(bareTokens[0]))) {
      add(bare, v);
    }
    if (/^KAB\.\s+/i.test(k)) {
      add(k.replace(/^KAB\.\s+/i, "KABUPATEN "), v);
    }
  }

  // 4. Kamus tambahan terverifikasi (kab/kota lain, PTN/UIN, RS vertikal)
  for (const [k, v] of Object.entries(EXTRA_PHRASES)) add(k, v);

  return { map, firstTokens, maxLen: Math.min(maxLen, 6) };
}

const PHRASE_INDEX = buildPhraseMap();
const RESOLVE_CACHE = new Map<string, string | null>();

function matchSegment(segment: string): string | null {
  const tokens = tokenizeUpper(segment);
  if (!tokens.length) return null;
  const { map, firstTokens, maxLen } = PHRASE_INDEX;
  const limit = Math.min(maxLen, tokens.length);
  for (let len = limit; len >= 1; len--) {
    const end = tokens.length - len;
    for (let i = 0; i <= end; i++) {
      if (!firstTokens.has(tokens[i])) continue;
      let phrase = tokens[i];
      for (let j = 1; j < len; j++) phrase += " " + tokens[i + j];
      const hit = map.get(phrase);
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * Resolusi provinsi berpresisi tinggi dari teks lokasi penempatan SSCASN.
 * - Memindai segmen `|` dari KANAN ke KIRI (unit penempatan paling spesifik lebih dulu,
 *   sehingga RSUD daerah tidak tertimpa provinsi RSUP pengampu di segmen induk).
 * - Di tiap segmen memakai pencocokan n-gram terpanjang-dulu + cache agar cepat (<25ms untuk 28 ribu baris).
 */
export function resolveProvinsiFromLokasi(text: string): string | null {
  if (!text) return null;
  const cached = RESOLVE_CACHE.get(text);
  if (cached !== undefined) return cached;

  let result: string | null = null;
  const segments = text.split("|");
  for (let s = segments.length - 1; s >= 0; s--) {
    const seg = segments[s].trim();
    if (!seg) continue;
    const hit = matchSegment(seg);
    if (hit) {
      result = hit;
      break;
    }
  }
  if (RESOLVE_CACHE.size < 20_000) RESOLVE_CACHE.set(text, result);
  return result;
}
