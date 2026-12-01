// [HAK MILIK Hifdzi] Materi edukasi 3 gangguan (dipakai Hero, kartu, dan pop-up)
export type Condition = {
  id: string;
  title: string;
  label: string;
  color: string;
  image: string;
  definition: string;
  symptoms: string[];
  factors: string[];
  management: string[];
};

export const conditions: Condition[] = [
  {
    id: "depresi",
    title: "Depresi",
    label: "Depresi",
    color: "#FF91AD",
    image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900&q=85",
    definition:
      "Depresi merupakan kondisi kesehatan mental yang ditandai dengan suasana hati sedih, kehilangan minat, atau berkurangnya kesenangan terhadap aktivitas sehari-hari dalam waktu yang berkepanjangan.",
    symptoms: [
      "Perasaan sedih atau kosong berkepanjangan.",
      "Kehilangan minat atau kesenangan terhadap aktivitas.",
      "Perubahan pola tidur.",
      "Mudah lelah dan kehilangan energi.",
      "Kesulitan berkonsentrasi.",
      "Merasa tidak berharga atau menyalahkan diri sendiri.",
    ],
    factors: [
      "Faktor biologis dan genetik.",
      "Faktor psikologis.",
      "Pengalaman hidup yang berat atau traumatis.",
      "Tekanan sosial dan lingkungan.",
    ],
    management: [
      "Menjaga pola tidur dan istirahat yang cukup.",
      "Melakukan aktivitas fisik secara teratur.",
      "Berbagi cerita dengan orang yang dipercaya.",
      "Melakukan aktivitas yang disukai secara bertahap.",
      "Mencari bantuan tenaga profesional jika diperlukan.",
    ],
  },
  {
    id: "kecemasan",
    title: "Kecemasan (Anxiety)",
    label: "Kecemasan",
    color: "#9362BE",
    image: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=900&q=85",
    definition:
      "Kecemasan merupakan kondisi ketika seseorang mengalami rasa khawatir, takut, atau gelisah secara berlebihan. Perasaan tersebut dapat muncul secara terus-menerus dan mengganggu aktivitas sehari-hari, bahkan ketika tidak terdapat ancaman yang jelas.",
    symptoms: [
      "Merasa khawatir secara berlebihan.",
      "Sulit mengendalikan pikiran yang mencemaskan.",
      "Gelisah dan sulit merasa tenang.",
      "Jantung berdebar lebih cepat.",
      "Mengalami ketegangan otot.",
      "Kesulitan tidur atau berkonsentrasi.",
    ],
    factors: [
      "Faktor biologis dan genetik.",
      "Pengalaman traumatis atau kejadian buruk.",
      "Tekanan pekerjaan, pendidikan, atau kehidupan sosial.",
      "Pola pikir dan faktor psikologis.",
      "Kondisi lingkungan yang penuh tekanan.",
    ],
    management: [
      "Melakukan latihan pernapasan dan relaksasi.",
      "Mengurangi konsumsi kafein berlebihan.",
      "Menjaga pola tidur secara teratur.",
      "Melakukan aktivitas fisik.",
      "Mengungkapkan perasaan kepada orang tepercaya.",
      "Mencari bantuan tenaga profesional jika diperlukan.",
    ],
  },
  {
    id: "stres",
    title: "Stres (Stress)",
    label: "Stres",
    color: "#FFBD4A",
    image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=900&q=85",
    definition:
      "Stres merupakan respons fisik dan emosional seseorang ketika menghadapi tekanan, tuntutan, atau situasi yang dianggap sulit. Stres merupakan respons yang wajar, tetapi jika berlangsung terus-menerus dapat memengaruhi kesehatan dan aktivitas sehari-hari.",
    symptoms: [
      "Mudah marah atau tersinggung.",
      "Merasa kewalahan menghadapi suatu keadaan.",
      "Kesulitan berkonsentrasi.",
      "Mengalami sakit kepala atau ketegangan otot.",
      "Perubahan pola tidur.",
      "Merasa lelah dan kehilangan motivasi.",
    ],
    factors: [
      "Tekanan pekerjaan atau tugas pendidikan.",
      "Masalah keluarga dan hubungan sosial.",
      "Kesulitan ekonomi.",
      "Perubahan besar dalam kehidupan.",
      "Kurangnya waktu istirahat.",
      "Lingkungan yang tidak mendukung.",
    ],
    management: [
      "Mengatur waktu dan menentukan prioritas.",
      "Memberikan waktu untuk istirahat.",
      "Melakukan olahraga atau aktivitas fisik.",
      "Melakukan kegiatan yang menyenangkan.",
      "Berbagi cerita dengan orang tepercaya.",
      "Mencari bantuan tenaga profesional jika stres sulit dikendalikan.",
    ],
  },
];
