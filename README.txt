SKULL BOY: TAIGA - source
Cau truc thu muc (khop voi du an cua ban):
  index.html            <- toan bo code game
  assets/imgs/*.png     <- sprite, tileset, effect
  assets/audios/        <- DAT FILE NHAC CUA BAN VAO DAY:
       intro_theme.wav    (nhac man hinh menu / loading / bang xep hang)
       music_theme.wav    (nhac nen luc choi)
       combat_theme.mp3   (nhac danh boss va mini-boss)
       credit_theme.mp3   (nhac khi thang game)
Neu thieu file nhac, game tu dong dung nhac tong hop bang code.

Chay thu: cd skull-boy-taiga && python3 -m http.server 8000  ->  http://localhost:8000
(Can chay qua server vi code doi mau sprite bang canvas.)

Phim: A/D di | SPACE nhay (2 lan) | SHIFT luot | J/X chem combo | F hoi mau | R LINH HON BAO (hoi chieu 40s)
      E mua sam / nghi ngoi | TAB hoac C xem chi so nhan vat | P tam dung | O cai dat (o menu) | M tat tieng
Tay cam: A nhay, X chem, B/RB luot, LB hoi mau, LT linh hon bao, Y nghi/mua, Start dung.
Credit: Taiga Asset Pack by vnitti (CC BY 4.0).

== BANG XEP HANG + LUU TIEN TRINH ==
Xem backend/README.md (Neon + Cloudflare Worker). Sau khi deploy, dan URL Worker vao dong `const API='';` dau script trong index.html.
Khong co API: game van chay, tien trinh luu trong trinh duyet, BXH chi hien ky luc ca nhan.
