# Noir Nyomozó – többágenses MI-kihallgatás

Egy 1940-es évekbeli noir gyilkossági nyomozójáték: négy gyanúsított, mindegyik külön MI-ágens, és csak a saját titkait ismeri.

## Futtatás

1. Telepítsd a Node.js 18 vagy újabb verzióját.
2. Másold a `.env.example` fájlt `.env` néven, és írd bele az OpenAI API-kulcsodat az `OPENAI_API_KEY=` után. (Anthropic-kulccsal is működik, lásd a fájl megjegyzéseit.)
3. Indítsd el: `npm start`, majd nyisd meg: http://localhost:3000

Nincs szükség `npm install`-ra. Minden MI-hívás az API-kulcsod terhére megy, egy kihallgatási kör 3 hívás.

## Modellek

Alapértelmezés OpenAI esetén: `gpt-5-mini` (gyors és alap feladatok), `gpt-5` (ügygenerálás és vádemelés kiértékelése). Ha a fiókodban más modellnevek érhetők el, írd át őket a `.env` fájlban. A játék JSON-t kér az MI-től, ezért erős modellel működik a legjobban: túl kicsi modellnél hibásabb lehet az ügy és ritkábban jön értelmezhető válasz.

Ha lassúnak érzed a játékot, csökkentsd a gondolkodási szintet (`EFFORT_*` változók).

## Fájlok

- `server.js`: kiszolgálja a játékot, és a `/api/ai` végponton továbbítja a kéréseket az MI-szolgáltatónak (három szint: gyors, alap, összetett).
- `public/index.html`, `public/style.css`: a háromoszlopos noir felület (sötét és világos téma).
- `public/app.js`: a játéklogika és a hat ágens.

## Az ágensek (public/app.js)

- Ügygenerátor és megoldhatósági ellenőrzés: `begin()`
- Bemeneti Védelmi ágens, Gyanúsított, Háttér-Játékmester: `send()`
- Memóriakezelő: `recall()` (karakterenkénti szóalapú keresés)
- Főügyész: `judge()`
- Determinisztikus állapotgép: az `S` objektum, a változtatásokat a játékmester javasolja, a kód korlátozza (`cl()`)

## Mi egyszerűsített

- Hang: a böngésző beszédszintézise olvas fel, a stressz a tempót és a hangmagasságot változtatja.
- Portrék: generált SVG-sziluettek.
- Memória: nem vektoradatbázis, hanem szóalapú keresés.
