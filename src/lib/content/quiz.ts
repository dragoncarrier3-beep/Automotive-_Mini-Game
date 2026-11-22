// Sample automotive quiz content (fictional-free factual questions) for the demo.
// The client's editorial team replaces/extends this through the admin dashboard.
type Row = {
  cat: string;
  lvl: 1 | 2 | 3;
  q: [string, string];
  o: [string, string][];
  a: number;
  x?: [string, string];
};

export const QUIZ_CATEGORIES: { id: string; fa: string; en: string }[] = [
  { id: "q-super", fa: "سوپراسپرت و هایپرکار", en: "Supercars & hypercars" },
  { id: "q-engine", fa: "موتور و مشخصات فنی", en: "Engines & specs" },
  { id: "q-f1", fa: "فرمول یک", en: "Formula 1" },
  { id: "q-history", fa: "تاریخ خودرو", en: "Automotive history" },
  { id: "q-makers", fa: "خودروسازان", en: "Manufacturers" },
  { id: "q-tech", fa: "فناوری خودرو", en: "Vehicle technology" },
  { id: "q-iran", fa: "خودرو در ایران", en: "Cars in Iran" },
];

export const QUIZ_ROWS: Row[] = [
  { cat: "q-makers", lvl: 1, q: ["کدام شرکت خودروی «۹۱۱» را می‌سازد؟", "Which company builds the 911?"], o: [["پورشه", "Porsche"], ["فراری", "Ferrari"], ["ب‌ام‌و", "BMW"], ["آئودی", "Audi"]], a: 0 },
  { cat: "q-makers", lvl: 1, q: ["نماد «اسب در حال جهش» متعلق به کدام برند است؟", "The 'prancing horse' emblem belongs to which brand?"], o: [["لامبورگینی", "Lamborghini"], ["فراری", "Ferrari"], ["مازراتی", "Maserati"], ["بوگاتی", "Bugatti"]], a: 1 },
  { cat: "q-makers", lvl: 1, q: ["نماد لامبورگینی چه حیوانی است؟", "Which animal appears on the Lamborghini emblem?"], o: [["شیر", "Lion"], ["اسب", "Horse"], ["گاو نر", "Bull"], ["عقاب", "Eagle"]], a: 2 },
  { cat: "q-makers", lvl: 2, q: ["نماد «نیزه‌ی سه‌شاخه» مربوط به کدام برند ایتالیایی است؟", "Which Italian brand uses a trident emblem?"], o: [["آلفا رومئو", "Alfa Romeo"], ["مازراتی", "Maserati"], ["فیات", "Fiat"], ["لانچیا", "Lancia"]], a: 1 },
  { cat: "q-makers", lvl: 2, q: ["ولوو در اصل متعلق به کدام کشور است؟", "Volvo was founded in which country?"], o: [["نروژ", "Norway"], ["آلمان", "Germany"], ["سوئد", "Sweden"], ["فنلاند", "Finland"]], a: 2 },
  { cat: "q-makers", lvl: 2, q: ["کونیگزگ (Koenigsegg) خودروساز کدام کشور است؟", "Koenigsegg is based in which country?"], o: [["سوئد", "Sweden"], ["دانمارک", "Denmark"], ["هلند", "Netherlands"], ["سوئیس", "Switzerland"]], a: 0 },
  { cat: "q-super", lvl: 2, q: ["بوگاتی ویرون از چه نوع موتوری استفاده می‌کند؟", "What engine layout powers the Bugatti Veyron?"], o: [["V12", "V12"], ["W16", "W16"], ["V10", "V10"], ["V8", "V8"]], a: 1, x: ["ویرون موتور ۸ لیتری W16 با چهار توربوشارژر دارد.", "The Veyron uses an 8.0-litre quad-turbo W16."] },
  { cat: "q-super", lvl: 3, q: ["کدام خودروی جاده‌ای صندلی راننده را در وسط کابین قرار داده است؟", "Which road car famously places the driver's seat in the centre?"], o: [["مک‌لارن F1", "McLaren F1"], ["فراری F40", "Ferrari F40"], ["پورشه کاررا GT", "Porsche Carrera GT"], ["پاگانی زوندا", "Pagani Zonda"]], a: 0 },
  { cat: "q-super", lvl: 2, q: ["بنیان‌گذار شرکت فراری چه کسی بود؟", "Who founded Ferrari?"], o: [["فروچو لامبورگینی", "Ferruccio Lamborghini"], ["انزو فراری", "Enzo Ferrari"], ["اتوره بوگاتی", "Ettore Bugatti"], ["فردیناند پورشه", "Ferdinand Porsche"]], a: 1 },
  { cat: "q-super", lvl: 3, q: ["شرکت بوگاتی را چه کسی تأسیس کرد؟", "Who founded Bugatti?"], o: [["اتوره بوگاتی", "Ettore Bugatti"], ["انزو فراری", "Enzo Ferrari"], ["کارل بنز", "Karl Benz"], ["لوئی شورولت", "Louis Chevrolet"]], a: 0 },
  { cat: "q-engine", lvl: 1, q: ["RPM مخفف چیست؟", "What does RPM stand for?"], o: [["دور بر دقیقه", "Revolutions per minute"], ["قدرت بر جرم", "Ratio of power to mass"], ["فشار بر متر", "Pressure per metre"], ["سرعت در ساعت", "Rate per mile"]], a: 0 },
  { cat: "q-engine", lvl: 1, q: ["واحد گشتاور در سیستم SI چیست؟", "What is the SI unit of torque?"], o: [["وات", "Watt"], ["نیوتن‌متر", "Newton-metre"], ["ژول بر ثانیه", "Joule per second"], ["اسب بخار", "Horsepower"]], a: 1 },
  { cat: "q-engine", lvl: 2, q: ["توربوشارژر با چه چیزی به حرکت درمی‌آید؟", "What drives a turbocharger?"], o: [["تسمه‌ی میل‌لنگ", "A crankshaft belt"], ["موتور الکتریکی", "An electric motor"], ["گازهای خروجی اگزوز", "Exhaust gases"], ["پمپ روغن", "The oil pump"]], a: 2, x: ["سوپرشارژر معمولاً با تسمه از میل‌لنگ می‌چرخد، اما توربو با گاز اگزوز.", "A supercharger is usually belt-driven; a turbo is spun by exhaust gas."] },
  { cat: "q-engine", lvl: 2, q: ["یک اسب بخار مکانیکی تقریباً معادل چند وات است؟", "One mechanical horsepower is roughly how many watts?"], o: [["۵۰۰", "500"], ["۷۴۶", "746"], ["۱۰۰۰", "1000"], ["۳۶۰", "360"]], a: 1 },
  { cat: "q-engine", lvl: 2, q: ["موتور خورجینی (Boxer) با کدام برند شناخته می‌شود؟", "Which brand is best known for boxer (flat) engines?"], o: [["سوبارو", "Subaru"], ["کیا", "Kia"], ["ولوو", "Volvo"], ["رنو", "Renault"]], a: 0 },
  { cat: "q-engine", lvl: 3, q: ["موتور دوار وانکل را کدام خودروساز در مدل‌های RX-7 و RX-8 به کار برد؟", "Which maker used the Wankel rotary engine in the RX-7 and RX-8?"], o: [["هوندا", "Honda"], ["مزدا", "Mazda"], ["نیسان", "Nissan"], ["سوزوکی", "Suzuki"]], a: 1 },
  { cat: "q-engine", lvl: 3, q: ["احتراق در موتور دیزل چگونه آغاز می‌شود؟", "How is combustion started in a diesel engine?"], o: [["شمع جرقه", "Spark plug"], ["حرارت ناشی از تراکم", "Heat of compression"], ["کاتالیزور", "Catalytic converter"], ["باتری", "Battery spark"]], a: 1 },
  { cat: "q-f1", lvl: 1, q: ["در استارت فرمول یک چند چراغ قرمز روشن می‌شود؟", "How many red lights are used for an F1 race start?"], o: [["۳", "3"], ["۴", "4"], ["۵", "5"], ["۶", "6"]], a: 2 },
  { cat: "q-f1", lvl: 1, q: ["مقر تیم فراری در فرمول یک کجاست؟", "Where is the Ferrari F1 team based?"], o: [["مونزا", "Monza"], ["مارانلو", "Maranello"], ["تورین", "Turin"], ["میلان", "Milan"]], a: 1 },
  { cat: "q-f1", lvl: 2, q: ["آیرتون سنا اهل کدام کشور بود؟", "Ayrton Senna was from which country?"], o: [["آرژانتین", "Argentina"], ["پرتغال", "Portugal"], ["برزیل", "Brazil"], ["اسپانیا", "Spain"]], a: 2 },
  { cat: "q-f1", lvl: 2, q: ["از سال ۲۰۱۴ موتورهای فرمول یک چه پیکربندی‌ای دارند؟", "Since 2014, F1 power units have used which configuration?"], o: [["V8 تنفس طبیعی", "Naturally aspirated V8"], ["V10", "V10"], ["V6 توربو هیبریدی ۱٫۶ لیتری", "1.6-litre turbo-hybrid V6"], ["V12", "V12"]], a: 2 },
  { cat: "q-f1", lvl: 3, q: ["کدام دو راننده هر کدام هفت قهرمانی جهان در فرمول یک دارند؟", "Which two drivers each hold seven F1 world titles?"], o: [["سنا و پروست", "Senna & Prost"], ["شوماخر و همیلتون", "Schumacher & Hamilton"], ["فتل و آلونسو", "Vettel & Alonso"], ["فانجیو و لائودا", "Fangio & Lauda"]], a: 1 },
  { cat: "q-history", lvl: 1, q: ["کارل بنز نخستین خودروی بنزینی ثبت‌شده را در کدام سال ثبت اختراع کرد؟", "In which year did Karl Benz patent his motor car?"], o: [["۱۸۸۶", "1886"], ["۱۹۰۸", "1908"], ["۱۸۶۰", "1860"], ["۱۹۱۴", "1914"]], a: 0 },
  { cat: "q-history", lvl: 2, q: ["فورد مدل T در کدام سال معرفی شد؟", "When was the Ford Model T introduced?"], o: [["۱۸۹۸", "1898"], ["۱۹۰۸", "1908"], ["۱۹۲۵", "1925"], ["۱۹۳۶", "1936"]], a: 1 },
  { cat: "q-history", lvl: 2, q: ["مسابقه‌ی ۲۴ ساعته‌ی لمان در کدام کشور برگزار می‌شود؟", "The 24 Hours of Le Mans takes place in which country?"], o: [["بلژیک", "Belgium"], ["ایتالیا", "Italy"], ["فرانسه", "France"], ["آلمان", "Germany"]], a: 2 },
  { cat: "q-history", lvl: 3, q: ["پیست مشهور «نوربرگ‌رینگ» در کدام کشور قرار دارد؟", "The Nürburgring circuit is in which country?"], o: [["اتریش", "Austria"], ["آلمان", "Germany"], ["سوئیس", "Switzerland"], ["بلژیک", "Belgium"]], a: 1 },
  { cat: "q-tech", lvl: 1, q: ["ABS مخفف چیست؟", "What does ABS stand for?"], o: [["سیستم ترمز ضدقفل", "Anti-lock Braking System"], ["سیستم تعلیق خودکار", "Automatic Balance Suspension"], ["کیسه‌ی هوای فعال", "Active Bag System"], ["فرمان کمکی", "Assisted Body Steering"]], a: 0 },
  { cat: "q-tech", lvl: 1, q: ["در سیستم AWD نیرو به کدام چرخ‌ها می‌رسد؟", "In an AWD car, which wheels receive power?"], o: [["فقط جلو", "Front only"], ["فقط عقب", "Rear only"], ["هر چهار چرخ", "All four wheels"], ["فقط یک چرخ", "One wheel"]], a: 2 },
  { cat: "q-tech", lvl: 2, q: ["تویوتا پریوس به عنوان نخستین خودروی ... انبوه‌تولید شناخته می‌شود.", "The Toyota Prius is known as the first mass-produced ... car."], o: [["برقی", "Electric"], ["هیبریدی", "Hybrid"], ["دیزلی", "Diesel"], ["هیدروژنی", "Hydrogen"]], a: 1 },
  { cat: "q-tech", lvl: 3, q: ["«خط قرمز» دورسنج نشان‌دهنده‌ی چیست؟", "What does the tachometer 'redline' indicate?"], o: [["حداکثر دور مجاز موتور", "Maximum safe engine speed"], ["دمای بالای روغن", "High oil temperature"], ["حداکثر سرعت خودرو", "Top vehicle speed"], ["کمبود سوخت", "Low fuel"]], a: 0 },
  { cat: "q-iran", lvl: 1, q: ["خودروی «پراید» در ایران توسط کدام شرکت تولید می‌شد؟", "Which company produced the Pride in Iran?"], o: [["ایران‌خودرو", "Iran Khodro"], ["سایپا", "SAIPA"], ["پارس‌خودرو", "Pars Khodro"], ["بهمن موتور", "Bahman Motor"]], a: 1 },
  { cat: "q-iran", lvl: 2, q: ["«سمند» محصول کدام خودروساز است؟", "Which manufacturer makes the Samand?"], o: [["سایپا", "SAIPA"], ["ایران‌خودرو", "Iran Khodro"], ["مدیران خودرو", "Modiran Vehicle"], ["کرمان موتور", "Kerman Motor"]], a: 1 },
  { cat: "q-iran", lvl: 3, q: ["پیکان بر پایه‌ی کدام خودروی بریتانیایی ساخته شد؟", "The Paykan was based on which British car?"], o: [["هیلمن هانتر", "Hillman Hunter"], ["مینی کوپر", "Mini Cooper"], ["فورد کورتینا", "Ford Cortina"], ["تریومف هرالد", "Triumph Herald"]], a: 0 },
];
